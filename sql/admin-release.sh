#!/usr/bin/env bash
set -euo pipefail
: "${SQL_RESOURCE_GROUP:?Set SQL_RESOURCE_GROUP}"
: "${SQL_SERVER_NAME:?Set SQL_SERVER_NAME}"
: "${SQL_SERVER_FQDN:?Set SQL_SERVER_FQDN}"
: "${SQL_DATABASE_NAME:?Set SQL_DATABASE_NAME}"
: "${SQL_IDENTITY_NAME:?Set SQL_IDENTITY_NAME to the managed identity display name}"
: "${SQL_MANAGED_IDENTITY_CLIENT_ID:?Set SQL_MANAGED_IDENTITY_CLIENT_ID to the managed identity client ID}"
: "${SQL_ADMIN_IP:?Set SQL_ADMIN_IP to the workstation public IPv4 address}"
[[ "$SQL_SERVER_FQDN" == "$SQL_SERVER_NAME.database.windows.net" ]] || { printf 'SQL hostname mismatch\n' >&2; exit 1; }
[[ "$SQL_IDENTITY_NAME" =~ ^[a-zA-Z0-9._-]{1,128}$ ]] || { printf 'Invalid identity name\n' >&2; exit 1; }
[[ "$SQL_MANAGED_IDENTITY_CLIENT_ID" =~ ^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$ ]] || { printf 'Invalid identity client ID\n' >&2; exit 1; }
[[ "$SQL_ADMIN_IP" =~ ^([0-9]{1,3}\.){3}[0-9]{1,3}$ ]] || { printf 'Invalid IPv4 address\n' >&2; exit 1; }
IFS=. read -r -a octets <<< "$SQL_ADMIN_IP"
for octet in "${octets[@]}"; do
  [[ "$octet" == 0 || "$octet" != 0* ]] && (( 10#$octet <= 255 )) || { printf 'Invalid IPv4 address\n' >&2; exit 1; }
done
[[ "$SQL_ADMIN_IP" != 0.0.0.0 ]] || { printf 'Refusing Azure-services firewall rule\n' >&2; exit 1; }
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
rule="wordle-team-it-release-$(date -u +%Y%m%d%H%M%S)-$$"
cleanup() {
  result=$1
  trap - EXIT
  if ! az sql server firewall-rule delete --resource-group "$SQL_RESOURCE_GROUP" --server "$SQL_SERVER_NAME" --name "$rule" --only-show-errors; then
    printf 'Verify and remove firewall rule %s manually if it exists.\n' "$rule" >&2
    result=1
  fi
  exit "$result"
}
trap 'cleanup $?' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
az sql server firewall-rule create --resource-group "$SQL_RESOURCE_GROUP" --server "$SQL_SERVER_NAME" --name "$rule" --start-ip-address "$SQL_ADMIN_IP" --end-ip-address "$SQL_ADMIN_IP" --only-show-errors >/dev/null
sqlcmd=(sqlcmd -S "tcp:${SQL_SERVER_FQDN},1433" -d "$SQL_DATABASE_NAME" -G -b -l 60)
case "${1:-}" in
  --table-check)
    node "$root/../api/scripts/import-table.cjs" --check
    exit
    ;;
  --table-cutover)
    "${sqlcmd[@]}" -Q "IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = '$SQL_IDENTITY_NAME' AND type = 'E' AND sid = CONVERT(binary(16), CONVERT(uniqueidentifier, '$SQL_MANAGED_IDENTITY_CLIENT_ID'))) THROW 50000, 'SQL principal does not match managed identity client ID', 1; DENY CONNECT, INSERT, UPDATE, DELETE TO [$SQL_IDENTITY_NAME]; DENY UPDATE ON dbo.Teams (owner_id) TO [$SQL_IDENTITY_NAME];"
    node "$root/../api/scripts/import-table.cjs" --apply
    exit
    ;;
  --table-abort)
    "${sqlcmd[@]}" -Q "REVOKE CONNECT, INSERT, UPDATE, DELETE FROM [$SQL_IDENTITY_NAME]; GRANT CONNECT TO [$SQL_IDENTITY_NAME]; GRANT UPDATE ON dbo.Teams (owner_id) TO [$SQL_IDENTITY_NAME];"
    exit
    ;;
  "")
    ;;
  *)
    printf 'Unknown operation
' >&2
    exit 1
    ;;
esac

"${sqlcmd[@]}" -Q "IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = '$SQL_IDENTITY_NAME') CREATE USER [$SQL_IDENTITY_NAME] FROM EXTERNAL PROVIDER; IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = '$SQL_IDENTITY_NAME' AND type = 'E' AND sid = CONVERT(binary(16), CONVERT(uniqueidentifier, '$SQL_MANAGED_IDENTITY_CLIENT_ID'))) THROW 50000, 'SQL principal does not match managed identity client ID', 1;"
bash "$root/migrate.sh"
"${sqlcmd[@]}" -Q "GRANT SELECT, INSERT, UPDATE ON dbo.Profiles TO [$SQL_IDENTITY_NAME]; GRANT SELECT, INSERT ON dbo.Teams TO [$SQL_IDENTITY_NAME]; GRANT UPDATE ON dbo.Teams (owner_id) TO [$SQL_IDENTITY_NAME]; GRANT SELECT, INSERT, DELETE ON dbo.Members TO [$SQL_IDENTITY_NAME]; GRANT SELECT, INSERT, DELETE ON dbo.Invites TO [$SQL_IDENTITY_NAME]; GRANT SELECT, INSERT ON dbo.Results TO [$SQL_IDENTITY_NAME];"
"${sqlcmd[@]}" -i "$root/verify.sql"
