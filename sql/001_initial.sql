SET XACT_ABORT ON;
BEGIN TRANSACTION;
DECLARE @lockResult int;
EXEC @lockResult = sys.sp_getapplock @Resource = 'wordle-team-it-schema', @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 30000;
IF @lockResult < 0 THROW 50000, 'Could not acquire migration lock', 1;
IF NOT EXISTS (SELECT 1 FROM dbo.SchemaMigrations WHERE version = '001_initial')
BEGIN
  CREATE TABLE dbo.Profiles (
    tenant_id uniqueidentifier NOT NULL,
    object_id uniqueidentifier NOT NULL,
    nickname nvarchar(40) NOT NULL,
    CONSTRAINT PK_Profiles PRIMARY KEY (tenant_id, object_id)
  );
  CREATE TABLE dbo.Teams (
    id uniqueidentifier NOT NULL PRIMARY KEY,
    name nvarchar(80) NOT NULL,
    owner_tenant_id uniqueidentifier NOT NULL,
    owner_object_id uniqueidentifier NOT NULL,
    CONSTRAINT FK_Teams_Owner FOREIGN KEY (owner_tenant_id, owner_object_id) REFERENCES dbo.Profiles (tenant_id, object_id)
  );
  CREATE TABLE dbo.Members (
    team_id uniqueidentifier NOT NULL,
    tenant_id uniqueidentifier NOT NULL,
    object_id uniqueidentifier NOT NULL,
    joined_at datetime2(7) NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_Members PRIMARY KEY (team_id, tenant_id, object_id),
    CONSTRAINT FK_Members_Team FOREIGN KEY (team_id) REFERENCES dbo.Teams (id),
    CONSTRAINT FK_Members_Profile FOREIGN KEY (tenant_id, object_id) REFERENCES dbo.Profiles (tenant_id, object_id)
  );
  CREATE TABLE dbo.Invites (
    token_hash binary(32) NOT NULL PRIMARY KEY,
    team_id uniqueidentifier NOT NULL REFERENCES dbo.Teams (id),
    expires_at datetime2(3) NOT NULL
  );
  CREATE TABLE dbo.Results (
    tenant_id uniqueidentifier NOT NULL,
    object_id uniqueidentifier NOT NULL,
    puzzle_id date NOT NULL,
    attempts tinyint NULL,
    created_at datetime2(7) NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_Results PRIMARY KEY (tenant_id, object_id, puzzle_id),
    CONSTRAINT FK_Results_Profile FOREIGN KEY (tenant_id, object_id) REFERENCES dbo.Profiles (tenant_id, object_id),
    CONSTRAINT CK_Results_Attempts CHECK (attempts IS NULL OR attempts BETWEEN 1 AND 6)
  );
  INSERT dbo.SchemaMigrations (version) VALUES ('001_initial');
END;
COMMIT TRANSACTION;