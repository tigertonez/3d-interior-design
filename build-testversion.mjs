import {execFileSync} from 'node:child_process'
import {mkdtempSync,renameSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('.',import.meta.url))
const name='First-Floor-Studio-Test.zip'
const temp=mkdtempSync(join(root,'dist','testversion-'))
try{
  // Use a fresh archive so an earlier ZIP can never carry over private files.
  const archive=join(temp,name)
  execFileSync('zip',['-j','-X','-9',archive,'dist/First-Floor-Studio.html','Erste-Schritte.txt'],{cwd:root,stdio:'inherit'})
  renameSync(archive,join(root,'dist',name))
  console.log('Built dist/'+name)
}finally{
  rmSync(temp,{recursive:true,force:true})
}
