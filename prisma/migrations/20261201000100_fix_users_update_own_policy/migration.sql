-- La version anterior de "users_update_own" consultaba public.users desde su propia politica
-- y toda actualizacion fallaba con "infinite recursion detected in policy".
-- La comparacion con los valores vigentes pasa a una funcion SECURITY DEFINER no expuesta.

CREATE OR REPLACE FUNCTION private.protected_profile_unchanged(
  new_email text,
  new_role public."Role",
  new_team_id text,
  new_is_leader boolean
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid()
      AND u.email = new_email
      AND u."role" = new_role
      AND u."teamId" IS NOT DISTINCT FROM new_team_id
      AND u."isLeader" = new_is_leader
  )
$$;

REVOKE ALL ON FUNCTION private.protected_profile_unchanged(text, public."Role", text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.protected_profile_unchanged(text, public."Role", text, boolean) TO authenticated;

DROP POLICY IF EXISTS "users_update_own" ON "public"."users";

-- El usuario edita sus datos personales, pero no su correo, rol, equipo ni liderazgo.
CREATE POLICY "users_update_own" ON "public"."users"
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (
    id = (SELECT auth.uid())
    AND private.protected_profile_unchanged(email, "role", "teamId", "isLeader")
  );
