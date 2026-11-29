#!/bin/bash
# Sobe o Postgres local (se preciso), recria o banco "t" com todas as migrações e roda o teste pedido.
B=/usr/lib/postgresql/16/bin
cd "$(dirname "$0")/.."
su postgres -s /bin/bash -c "$B/pg_ctl -D /tmp/pgdata status" >/dev/null 2>&1 || { su postgres -s /bin/bash -c "$B/pg_ctl -D /tmp/pgdata -o '-p 5544 -k /tmp' -l /tmp/pg.log start" >/dev/null; sleep 2; }
P="$B/psql -h /tmp -p 5544 -U postgres -q"
$B/dropdb -h /tmp -p 5544 -U postgres --if-exists t; $B/createdb -h /tmp -p 5544 -U postgres t
for f in tests/stub_supabase.sql supabase/schema.sql $(ls supabase/0*.sql | sort); do
  $P -v ON_ERROR_STOP=1 -d t -f "$f" >/dev/null 2>/tmp/mig.err || { echo "FALHOU $f"; cat /tmp/mig.err | grep -v NOTICE | head -5; }
done
for t in "$@"; do echo "===== $t"; $P -d t -f "tests/$t.sql" 2>&1 | grep -v NOTICE; done
