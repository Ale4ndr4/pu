-- Roles
CREATE TYPE public.app_role AS ENUM ('admin', 'armador');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Cada usuario ve sus propios roles" ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id)
$$;

REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated, service_role;

-- Grants on existing tables (none existed)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categorias, public.productos, public.tableros, public.bom_detalle, public.movimientos TO authenticated;
GRANT ALL ON public.categorias, public.productos, public.tableros, public.bom_detalle, public.movimientos TO service_role;
GRANT SELECT ON public.v_inventario TO authenticated, service_role;

-- Replace open policies
DROP POLICY IF EXISTS "Acceso usuarios autenticados" ON public.categorias;
DROP POLICY IF EXISTS "Acceso usuarios autenticados" ON public.productos;
DROP POLICY IF EXISTS "Acceso usuarios autenticados" ON public.tableros;
DROP POLICY IF EXISTS "Acceso usuarios autenticados" ON public.bom_detalle;
DROP POLICY IF EXISTS "Acceso usuarios autenticados" ON public.movimientos;

ALTER TABLE public.categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tableros ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bom_detalle ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimientos ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['categorias','productos','tableros','bom_detalle'] LOOP
    EXECUTE format('CREATE POLICY "Personal puede consultar" ON public.%I FOR SELECT TO authenticated USING (public.is_staff(auth.uid()))', t);
    EXECUTE format('CREATE POLICY "Admin puede crear" ON public.%I FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), ''admin''))', t);
    EXECUTE format('CREATE POLICY "Admin puede editar" ON public.%I FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), ''admin'')) WITH CHECK (public.has_role(auth.uid(), ''admin''))', t);
    EXECUTE format('CREATE POLICY "Admin puede eliminar" ON public.%I FOR DELETE TO authenticated USING (public.has_role(auth.uid(), ''admin''))', t);
  END LOOP;
END $$;

CREATE POLICY "Personal puede consultar" ON public.movimientos FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "Personal puede registrar" ON public.movimientos FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Admin puede editar" ON public.movimientos FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin puede eliminar" ON public.movimientos FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Stock validation: no movement may leave negative stock
CREATE OR REPLACE FUNCTION public.validar_stock_movimiento()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c integer;
  stock numeric;
  descr text;
BEGIN
  FOR c IN
    SELECT DISTINCT x FROM unnest(ARRAY[
      CASE WHEN TG_OP <> 'DELETE' THEN NEW.codigo END,
      CASE WHEN TG_OP <> 'INSERT' THEN OLD.codigo END]) AS x
    WHERE x IS NOT NULL ORDER BY x
  LOOP
    -- Lock the product row to serialize concurrent movements on it
    SELECT p.descripcion INTO descr FROM productos p WHERE p.codigo = c FOR UPDATE;
    SELECT p.stock_inicial + COALESCE(SUM(CASE WHEN m.tipo = 'Entrada' THEN m.cantidad
                                                WHEN m.tipo = 'Salida' THEN -m.cantidad ELSE 0 END), 0)
      INTO stock
      FROM productos p LEFT JOIN movimientos m ON m.codigo = p.codigo
     WHERE p.codigo = c GROUP BY p.stock_inicial;
    IF stock < 0 THEN
      RAISE EXCEPTION 'Stock insuficiente para "%" (código %): faltan % unidades', descr, c, -stock
        USING ERRCODE = 'P0001';
    END IF;
  END LOOP;
  RETURN NULL;
END $$;

CREATE TRIGGER trg_validar_stock_movimiento
AFTER INSERT OR UPDATE OR DELETE ON public.movimientos
FOR EACH ROW EXECUTE FUNCTION public.validar_stock_movimiento();

REVOKE ALL ON FUNCTION public.validar_stock_movimiento() FROM PUBLIC, anon, authenticated;

-- Atomic board output (runs with caller permissions, so RLS applies)
CREATE OR REPLACE FUNCTION public.registrar_salida_tablero(
  p_id_tablero text,
  p_unidades numeric DEFAULT 1,
  p_responsable text DEFAULT NULL,
  p_observaciones text DEFAULT NULL
) RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN
    RAISE EXCEPTION 'No autorizado' USING ERRCODE = '42501';
  END IF;
  IF p_unidades IS NULL OR p_unidades <= 0 THEN
    RAISE EXCEPTION 'La cantidad de tableros debe ser mayor que cero';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM tableros WHERE id_tablero = p_id_tablero AND activo) THEN
    RAISE EXCEPTION 'El tablero % no existe o está inactivo', p_id_tablero;
  END IF;

  INSERT INTO movimientos (tipo, codigo, cantidad, responsable, observaciones, id_tablero)
  SELECT 'Salida', b.codigo, b.cantidad_requerida * p_unidades, p_responsable, p_observaciones, p_id_tablero
    FROM bom_detalle b WHERE b.id_tablero = p_id_tablero ORDER BY b.codigo;
  GET DIAGNOSTICS n = ROW_COUNT;

  IF n = 0 THEN
    RAISE EXCEPTION 'El tablero % no tiene lista de materiales', p_id_tablero;
  END IF;
  RETURN n;
END $$;

REVOKE ALL ON FUNCTION public.registrar_salida_tablero(text, numeric, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_salida_tablero(text, numeric, text, text) TO authenticated, service_role;

-- Storage: fotos-productos
CREATE POLICY "Personal puede ver fotos" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'fotos-productos' AND public.is_staff(auth.uid()));
CREATE POLICY "Admin puede subir fotos" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'fotos-productos' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin puede cambiar fotos" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'fotos-productos' AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (bucket_id = 'fotos-productos' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin puede eliminar fotos" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'fotos-productos' AND public.has_role(auth.uid(), 'admin'));