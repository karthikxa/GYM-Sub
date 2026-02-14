-- ============================================
-- 1. CLEANUP: DROP OLD FUNCTIONS & POLICIES
-- ============================================
DROP FUNCTION IF EXISTS delete_member(UUID);
DROP FUNCTION IF EXISTS delete_paid(UUID);
DROP FUNCTION IF EXISTS delete_expired(UUID);
DROP FUNCTION IF EXISTS sync_member_expirations();
DROP FUNCTION IF EXISTS renew_member_subscription(UUID, INTEGER);

-- Clear old policies to avoid "already exists" errors
DROP POLICY IF EXISTS "members_all_access" ON members;
DROP POLICY IF EXISTS "paid_all_access" ON paid;
DROP POLICY IF EXISTS "expired_all_access" ON expired;

-- ============================================
-- 2. TABLES DEFINITION
-- ============================================
CREATE TABLE IF NOT EXISTS members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    phone TEXT,
    gender TEXT,
    age INTEGER,
    join_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS paid (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    plan_type TEXT NOT NULL,
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    expiry_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS expired (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    plan_type TEXT NOT NULL,
    start_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 3. HIERARCHICAL DELETE FUNCTIONS
-- ============================================

-- [HIERARCHY 1]: DELETE MEMBER -> also deletes Paid & Expired
CREATE OR REPLACE FUNCTION delete_member(p_member_id UUID)
RETURNS void AS $$
BEGIN
    DELETE FROM expired WHERE member_id = p_member_id;
    DELETE FROM paid WHERE member_id = p_member_id;
    DELETE FROM members WHERE id = p_member_id;
    
    IF NOT FOUND THEN
        RAISE NOTICE 'Member ID % not found.', p_member_id;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- [HIERARCHY 2]: DELETE PAID -> also deletes Expired (but leaves Member)
CREATE OR REPLACE FUNCTION delete_paid(p_member_id UUID)
RETURNS void AS $$
BEGIN
    DELETE FROM expired WHERE member_id = p_member_id;
    DELETE FROM paid WHERE member_id = p_member_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- [HIERARCHY 3]: DELETE EXPIRED -> only deletes Expired record
CREATE OR REPLACE FUNCTION delete_expired(p_member_id UUID)
RETURNS void AS $$
BEGIN
    DELETE FROM expired WHERE member_id = p_member_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 4. UTILITY FUNCTIONS
-- ============================================
CREATE OR REPLACE FUNCTION sync_member_expirations()
RETURNS void AS $$
BEGIN
    INSERT INTO expired (member_id, plan_type, start_date, expiry_date)
    SELECT member_id, plan_type, start_date, expiry_date
    FROM paid
    WHERE expiry_date < CURRENT_DATE;

    DELETE FROM paid
    WHERE expiry_date < CURRENT_DATE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION renew_member_subscription(record_id UUID, months_to_add INTEGER)
RETURNS void AS $$
DECLARE
    v_member_id UUID;
    v_plan_type TEXT;
BEGIN
    SELECT member_id, plan_type INTO v_member_id, v_plan_type
    FROM expired
    WHERE id = record_id;

    IF v_member_id IS NULL THEN
        RAISE EXCEPTION 'Record % not found in Expired table', record_id;
    END IF;

    INSERT INTO paid (member_id, plan_type, start_date, expiry_date)
    VALUES (
        v_member_id,
        v_plan_type,
        CURRENT_DATE,
        (CURRENT_DATE + (months_to_add || ' months')::interval)::date
    );

    DELETE FROM expired WHERE id = record_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 5. RLS POLICIES (Allow access)
-- ============================================
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE paid ENABLE ROW LEVEL SECURITY;
ALTER TABLE expired ENABLE ROW LEVEL SECURITY;

CREATE POLICY "members_all_access" ON members FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);
CREATE POLICY "paid_all_access" ON paid FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);
CREATE POLICY "expired_all_access" ON expired FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

-- ============================================
-- 6. PERMISSIONS
-- ============================================
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;