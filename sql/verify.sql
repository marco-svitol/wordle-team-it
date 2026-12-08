SET NOCOUNT ON;
IF (SELECT COUNT(*) FROM sys.tables WHERE schema_id = SCHEMA_ID('dbo') AND name IN ('SchemaMigrations','Profiles','Teams','Members','Invites','Results')) <> 6
  THROW 50000, 'Missing application tables', 1;
IF (SELECT COUNT(*) FROM sys.key_constraints WHERE type = 'PK' AND parent_object_id IN (OBJECT_ID('dbo.Profiles'), OBJECT_ID('dbo.Teams'), OBJECT_ID('dbo.Members'), OBJECT_ID('dbo.Invites'), OBJECT_ID('dbo.Results'))) <> 5
  THROW 50000, 'Missing application primary keys', 1;
IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_Results_Attempts' AND parent_object_id = OBJECT_ID('dbo.Results'))
  THROW 50000, 'Missing result constraint', 1;
IF NOT EXISTS (SELECT 1 FROM dbo.SchemaMigrations WHERE version = '001_initial')
  THROW 50000, 'Initial migration missing', 1;
IF NOT EXISTS (SELECT 1 FROM dbo.SchemaMigrations WHERE version = '002_accountless')
   OR ISNULL(COL_LENGTH('dbo.Profiles', 'player_id'), 0) <> 32
  THROW 50000, 'Device-based teams migration missing', 1;
SELECT version, applied_at FROM dbo.SchemaMigrations ORDER BY version;
