#!/bin/sh
set -eu
umask 027
mkdir -p /app/storage/framework/cache/data /app/storage/framework/sessions /app/storage/framework/views /app/storage/logs /app/storage/app/private /app/storage/app/public /app/bootstrap/cache
exec "$@"
