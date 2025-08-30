-- Migration: Add multi-user support with invitations and roles
-- Version: 2.0
-- Date: 2025-01-29

-- Step 1: Add auth_user_id to doutores table for mapping logged users to doctors
ALTER TABLE doutores 
ADD COLUMN IF NOT EXISTS auth_user_id uuid UNIQUE,
ADD CONSTRAINT fk_doutores_auth_user 
  FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

-- Step 2: Create usuarios_clinicas table for user-clinic relationships
CREATE TABLE IF NOT EXISTS usuarios_clinicas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  clinic_id uuid NOT NULL REFERENCES clinicas(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin', 'funcionario')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, clinic_id)
);

-- Step 3: Create invitations table
CREATE TABLE IF NOT EXISTS invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES clinicas(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'funcionario')),
  token text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  invited_by uuid NOT NULL REFERENCES auth.users(id),
  doctor_id uuid REFERENCES doutores(id) ON DELETE SET NULL, -- Optional link to specific doctor
  expires_at timestamptz NOT NULL,
  redeemed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Step 4: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_usuarios_clinicas_user_id ON usuarios_clinicas(user_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_clinicas_clinic_id ON usuarios_clinicas(clinic_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_clinicas_role ON usuarios_clinicas(role);

CREATE INDEX IF NOT EXISTS idx_invitations_clinic_id ON invitations(clinic_id);
CREATE INDEX IF NOT EXISTS idx_invitations_email ON invitations(email);
CREATE INDEX IF NOT EXISTS idx_invitations_status ON invitations(status);
CREATE INDEX IF NOT EXISTS idx_invitations_token ON invitations(token);
CREATE INDEX IF NOT EXISTS idx_invitations_expires_at ON invitations(expires_at);

CREATE INDEX IF NOT EXISTS idx_doutores_auth_user_id ON doutores(auth_user_id);

-- Step 5: Create RLS policies
ALTER TABLE usuarios_clinicas ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;

-- Users can only see their own clinic relationships
CREATE POLICY "Users can view own clinic relationships" ON usuarios_clinicas
  FOR SELECT USING (auth.uid() = user_id);

-- Only admins can manage clinic relationships
CREATE POLICY "Admins can manage clinic relationships" ON usuarios_clinicas
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM usuarios_clinicas uc 
      WHERE uc.user_id = auth.uid() 
      AND uc.clinic_id = usuarios_clinicas.clinic_id 
      AND uc.role = 'admin'
    )
  );

-- Only admins can manage invitations
CREATE POLICY "Admins can manage invitations" ON invitations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM usuarios_clinicas uc 
      WHERE uc.user_id = auth.uid() 
      AND uc.clinic_id = invitations.clinic_id 
      AND uc.role = 'admin'
    )
  );

-- Public can view invitations by token (for validation)
CREATE POLICY "Public can view invitations by token" ON invitations
  FOR SELECT USING (TRUE);

-- Step 6: Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Step 7: Create triggers for updated_at
CREATE TRIGGER update_usuarios_clinicas_updated_at 
  BEFORE UPDATE ON usuarios_clinicas 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invitations_updated_at 
  BEFORE UPDATE ON invitations 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Step 8: Insert default admin user for existing clinic (if exists)
-- This should be customized per installation
-- INSERT INTO usuarios_clinicas (user_id, clinic_id, role)
-- SELECT 
--   (SELECT id FROM auth.users WHERE email = 'admin@clinica.com' LIMIT 1),
--   (SELECT id FROM clinicas LIMIT 1),
--   'admin'
-- WHERE NOT EXISTS (
--   SELECT 1 FROM usuarios_clinicas 
--   WHERE clinic_id = (SELECT id FROM clinicas LIMIT 1)
--   AND role = 'admin'
-- );

-- Step 9: Create view for easier querying of clinic members
CREATE OR REPLACE VIEW clinic_members AS
SELECT 
  uc.clinic_id,
  uc.user_id,
  uc.role,
  uc.created_at as joined_at,
  au.email,
  au.created_at as user_created_at,
  d.id as doctor_id,
  d.name as doctor_name,
  d.specialty
FROM usuarios_clinicas uc
JOIN auth.users au ON uc.user_id = au.id
LEFT JOIN doutores d ON d.auth_user_id = uc.user_id;

COMMENT ON VIEW clinic_members IS 'View combining user-clinic relationships with user details and optional doctor info';
