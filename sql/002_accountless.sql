SET XACT_ABORT ON;
BEGIN TRANSACTION;
DECLARE @lockResult int;
EXEC @lockResult = sys.sp_getapplock @Resource = 'wordle-team-it-schema', @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 30000;
IF @lockResult < 0 THROW 50000, 'Could not acquire migration lock', 1;
IF NOT EXISTS (SELECT 1 FROM dbo.SchemaMigrations WHERE version = '002_accountless')
BEGIN
  -- The beta account-based data is disposable. Keep the migration history.
  DROP TABLE dbo.Invites, dbo.Members, dbo.Teams, dbo.Results, dbo.Profiles;

  EXEC sys.sp_executesql N'
    CREATE TABLE dbo.Profiles (
      player_id binary(32) NOT NULL PRIMARY KEY,
      nickname nvarchar(40) NOT NULL
    );
    CREATE TABLE dbo.Teams (
      id uniqueidentifier NOT NULL PRIMARY KEY,
      name nvarchar(80) NOT NULL,
      owner_id binary(32) NOT NULL REFERENCES dbo.Profiles(player_id)
    );
    CREATE TABLE dbo.Members (
      team_id uniqueidentifier NOT NULL REFERENCES dbo.Teams(id),
      player_id binary(32) NOT NULL REFERENCES dbo.Profiles(player_id),
      joined_at datetime2(7) NOT NULL DEFAULT SYSUTCDATETIME(),
      CONSTRAINT PK_Members PRIMARY KEY (team_id, player_id)
    );
    CREATE INDEX IX_Members_Player ON dbo.Members (player_id, team_id);
    CREATE TABLE dbo.Invites (
      token_hash binary(32) NOT NULL PRIMARY KEY,
      team_id uniqueidentifier NOT NULL REFERENCES dbo.Teams(id),
      expires_at datetime2(3) NOT NULL
    );
    CREATE TABLE dbo.Results (
      player_id binary(32) NOT NULL REFERENCES dbo.Profiles(player_id),
      puzzle_id date NOT NULL,
      attempts tinyint NULL,
      created_at datetime2(7) NOT NULL DEFAULT SYSUTCDATETIME(),
      CONSTRAINT PK_Results PRIMARY KEY (player_id, puzzle_id),
      CONSTRAINT CK_Results_Attempts CHECK (attempts IS NULL OR attempts BETWEEN 1 AND 6)
    );';
  INSERT dbo.SchemaMigrations (version) VALUES ('002_accountless');
END;
COMMIT TRANSACTION;
