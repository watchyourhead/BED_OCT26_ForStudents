-- =====================================================================
-- s8-auth-setup.sql   Session 8: Who Are You? (BED OCT26)
--
-- Open this file in SSMS and click Execute.
-- It is safe to run as many times as you like. Run it:
--   * once in Part 1, to make the MemberAccount table
--   * again when a check says "Member already has an account"
--     and you did not expect it. It removes the accounts you made
--     and puts back the two test accounts.
-- =====================================================================

USE NPBookstore;
GO

-- 1. Make the table, only if it is not there yet.
--    One row = one member's login. The password is NEVER stored:
--    only its bcrypt hash (always 60 characters long).
IF OBJECT_ID('dbo.MemberAccount') IS NULL
BEGIN
  CREATE TABLE dbo.MemberAccount
  (
    MemberID      smallint     NOT NULL,
    PasswordHash  varchar(60)  NOT NULL,
    Role          varchar(10)  NOT NULL DEFAULT ('member')
                               CHECK (Role IN ('member', 'staff')),
    CONSTRAINT PK_MemberAccount PRIMARY KEY (MemberID),
    CONSTRAINT FK_MemberAccount_MemberID FOREIGN KEY (MemberID)
      REFERENCES dbo.Member(MemberID)
  );
END
GO

-- 2. Members log in with their email (EmailAddr in the Member table).
--    Member 2 has no email in NPBookstore, so give it one.
UPDATE dbo.Member SET EmailAddr = 'meiling@freemail.com.sg'
WHERE MemberID = 2 AND EmailAddr IS NULL;
GO

-- 3. Two members must never share an email. Empty (NULL) emails are allowed.
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UQ_Member_EmailAddr')
  CREATE UNIQUE INDEX UQ_Member_EmailAddr ON dbo.Member (EmailAddr)
  WHERE EmailAddr IS NOT NULL;
GO

-- 4. Start again: remove every account.
DELETE FROM MemberAccount;

-- 5. Two test accounts. The hashes were made with bcryptjs, cost 10.
--      Member 1 (Chan Kim Kim)  kimkim@freemail.com.sg   password: reader2027   role: member
--      Member 2 (Tan Mei Ling)  meiling@freemail.com.sg  password: staff2027    role: staff
--    Member 2 is staff because the database team said so (this script).
--    The API can never make a staff account.
INSERT INTO MemberAccount (MemberID, PasswordHash, Role) VALUES
  (1, '$2b$10$Gr9c2zmldmmHstHJQzc8hOwLi.3fTEMbIHrmeY2wJYP.GKnO9dpru', 'member'),
  (2, '$2b$10$XBEyDHWK2PgbkPYmQfw.BurJPBd519t.0cHC2jWd//oFQ/QfeAHPW', 'staff');

-- 6. Look: two rows. The PasswordHash column starts with $2b$10$.
SELECT a.MemberID, m.EmailAddr, a.PasswordHash, a.Role
FROM MemberAccount a JOIN Member m ON m.MemberID = a.MemberID;
