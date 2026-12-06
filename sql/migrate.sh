#!/usr/bin/env bash
set -euo pipefail
: "${SQL_SERVER_FQDN:?Set SQL_SERVER_FQDN}"
: "${SQL_DATABASE_NAME:?Set SQL_DATABASE_NAME}"
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
sqlcmd=(sqlcmd -S "tcp:${SQL_SERVER_FQDN},1433" -d "$SQL_DATABASE_NAME" -G -b -l 60)
"${sqlcmd[@]}" -Q "IF OBJECT_ID('dbo.SchemaMigrations', 'U') IS NULL CREATE TABLE dbo.SchemaMigrations (version varchar(128) NOT NULL PRIMARY KEY, applied_at datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME());"
for file in "$root"/[0-9][0-9][0-9]_*.sql; do
  [[ -f "$file" ]] || continue
  version="$(basename "$file" .sql)"
  [[ "$version" =~ ^[0-9]{3}_[A-Za-z0-9_]+$ ]] || { printf 'Invalid migration name: %s\n' "$version" >&2; exit 1; }
  applied="$("${sqlcmd[@]}" -h -1 -W -Q "SET NOCOUNT ON; SELECT COUNT(*) FROM dbo.SchemaMigrations WHERE version = '$version';" | tr -d '[:space:]')"
  if [[ "$applied" == 0 ]]; then
    printf 'Applying %s\n' "$version"
    "${sqlcmd[@]}" -i "$file"
  elif [[ "$applied" != 1 ]]; then
    printf 'Cannot determine migration status: %s\n' "$version" >&2
    exit 1
  fi
done