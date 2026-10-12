import pathlib,re,tarfile
backup=pathlib.Path('/var/backups/zorvantrading.com/asv-current-backup-path').read_text().strip()
files=list(pathlib.Path('/etc/nginx/conf.d').glob('*.conf'))
with tarfile.open(backup+'/nginx-conf-before-http2-syntax.tar.gz','w:gz') as archive:
 for file in files:archive.add(file,arcname=file.name)
changed=[]
for file in files:
 lines=file.read_text().splitlines();out=[];inserted=False;updated=False
 for line in lines:
  if re.match(r'^\s*server\s*\{',line):inserted=False
  match=re.match(r'^(\s*)listen\s+(.+?)\s+http2(.*);\s*$',line)
  if match:
   indent,address,remaining=match.groups();out.append(f'{indent}listen {address}{remaining};')
   if not inserted:out.append(f'{indent}http2 on;');inserted=True
   updated=True
  else:out.append(line)
 if updated:file.write_text('\n'.join(out)+'\n');changed.append(file.name)
print('Updated HTTP/2 directive syntax:',', '.join(changed))
