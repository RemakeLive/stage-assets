// Optional host binding. A copied SDK without a package imports map has
// no built-in furniture. Errors inside a configured provider must propagate.
function provider(){
  try{return import.meta.resolve('#architecture-library')}
  catch(error){if(error.code!=='ERR_PACKAGE_IMPORT_NOT_DEFINED')throw error}
}
const url=provider()
export const {library=[],context}=url?await import(url):{}
