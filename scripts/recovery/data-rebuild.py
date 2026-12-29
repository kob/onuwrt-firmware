"""On the flashing host: arm before flashing; run watch during the next boot."""
import argparse
import hashlib
import json
import os
import re
import subprocess
import time
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('state', type=Path, help='unique ticket path on the flashing host')
cmd = parser.add_subparsers(dest='action', required=True)
arm = cmd.add_parser('arm')
arm.add_argument('host', help='trusted SSH host alias for this ONU')
arm.add_argument('image', type=Path)
arm.add_argument('sha256', help='expected digest from the matching release')
arm.add_argument('--erase-data', action='store_true', required=True)
cmd.add_parser('watch')
a = parser.parse_args()

def ssh(host, command, **kw):
    if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9@._-]*', host):
        raise ValueError('invalid SSH host')
    return subprocess.run(['ssh', '-T', '-oBatchMode=yes', '-oStrictHostKeyChecking=yes',
                           '-oConnectTimeout=4', host, command], **kw)

def probe(host):
    p = ssh(host, 'cat /proc/sys/kernel/random/boot_id; '
            'if test -f /dev/.onu-attach-failed; then echo failed; '
            'elif grep -q " /overlay ubifs " /proc/mounts; then echo healthy; else echo wait; fi',
            capture_output=True, text=True, timeout=12)
    lines = p.stdout.splitlines()
    return lines if p.returncode == 0 and len(lines) == 2 else ('', 'wait')

if a.action == 'arm':
    boot, status = probe(a.host)
    if status != 'healthy':
        raise SystemExit('Arm from a healthy device before the fresh flash.')
    image = a.image.resolve()
    if image.stat().st_size > 1216*128*1024 or hashlib.sha256(image.read_bytes()).hexdigest() != a.sha256:
        raise SystemExit('Unexpected recovery image size or digest.')
    with a.state.open('x') as f:
        json.dump(dict(host=a.host, image=str(image), digest=a.sha256, boot=boot,
                       expires=time.time()+1800), f)
        f.flush()
        os.fsync(f.fileno())
else:
    ticket = json.loads(a.state.read_text())
    while time.time() < ticket['expires']:
        try:
            boot, status = probe(ticket['host'])
        except subprocess.TimeoutExpired:
            boot, status = '', 'wait'
        if boot and boot != ticket['boot'] and status in ('healthy', 'failed'):
            # Atomic rename consumes the authorization before any device writes.
            a.state.rename(str(a.state)+'.used')
            if status == 'healthy':
                print('New boot attached the existing volumes.')
                break
            with open(ticket['image'], 'rb') as image:
                p = ssh(ticket['host'], '/sbin/onu-rebuild-data '+ticket['digest'], stdin=image)
            raise SystemExit(p.returncode)
        time.sleep(3)
    else:
        raise SystemExit('Ticket expired; no rebuild.')
