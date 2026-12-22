#!/bin/bash
# usage: run.sh <app_dir> <label>
APP=$1; LABEL=$2
ANON=$(node -e 'const b=o=>Buffer.from(JSON.stringify(o)).toString("base64url");console.log(b({alg:"HS256",typ:"JWT"})+"."+b({role:"anon",iss:"supabase"})+".sig")')
cd $APP
rm -rf dist-test
VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_PUBLISHABLE_KEY=$ANON npx vite build --outDir dist-test --logLevel warn 2>&1 | tail -5
node /home/claude/work/testing/mock-supabase.mjs > /tmp/mock-$LABEL.log 2>&1 &
MPID=$!
npx vite preview --outDir dist-test --port 4173 --strictPort > /tmp/preview-$LABEL.log 2>&1 &
PPID2=$!
sleep 3
LABEL=$LABEL python3 /home/claude/work/testing/e2e.py
RC=$?
kill $MPID $PPID2 2>/dev/null
exit $RC
