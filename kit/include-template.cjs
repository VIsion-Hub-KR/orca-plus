const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {listOrcadTemplateResourcePaths:paths,verifyPackagedOrcadTemplate:verify}=require('./source/config/scripts/orcad-distribution/template/verify-packaged-orcad-template.cjs')
// The official app of the same version; another copy can be named when the installed one is older.
const original=path.join(process.env.ORCA_OFFICIAL_APP||'/Applications/Orca.app','Contents/Resources'), local=path.resolve('dist/mac-arm64/Orca+.app/Contents/Resources')
const manifest='orcad-template/orcad-template.json'
const m=JSON.parse(fs.readFileSync(path.join(original,manifest)))
verify(original)
const diff=p=>!fs.existsSync(path.join(local,p)) || !fs.readFileSync(path.join(original,p)).equals(fs.readFileSync(path.join(local,p)))
const shared=paths(m).filter(p=>!p.startsWith('orcad-template/'))
console.log('differences',shared.filter(diff).length,shared.filter(diff).slice(0,4))
if(!process.argv.includes('--install'))process.exit()
function copy(p,q=p) {
 const src=path.join(original,p),dst=path.join(local,q)
 if(!src.startsWith(original+'/')||!dst.startsWith(local+'/'))throw Error('path')
 fs.mkdirSync(path.dirname(dst),{recursive:true})
 fs.copyFileSync(src,dst)
}
fs.cpSync(path.join(original,'orcad-template'),path.join(local,'orcad-template'),{recursive:true,errorOnExist:true,force:false})
for(const [name,p] of Object.entries(m.packagedCommonPaths)){
 if(!diff(p))continue
 copy(p,'orcad-template/'+name)
 delete m.packagedCommonPaths[name]
}
for(const p of paths(m)){
 if(p.startsWith('orcad-template/')||!diff(p))continue
 if(!/^(ripgrep\/|agent-browser-darwin-arm64$)/.test(p))throw Error(p)
 copy(p)
}
fs.writeFileSync(path.join(local,manifest),JSON.stringify(m))
verify(local)
