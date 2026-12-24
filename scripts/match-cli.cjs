#!/usr/bin/env node
'use strict';
// Independent GEDCOM identity review. Data is loaded and processed only locally.
const {readFileSync,statSync}=require('node:fs');
const {parseArgs,TextDecoder}=require('node:util');
const M=require('../dist/match-core.js');
const LIMIT=20*1024*1024;
const help=`Usage:
  node scripts/match-cli.cjs BEFORE.ged AFTER.ged [--mapping MAPPING.json] [--details] [--check]
 
Independent GEDCOM exports: suggestions are heuristics, not identity proof.
  --mapping FILE   Reviewed mapping exported from the application (optional).
                   Without a mapping, no identity or relationship is confirmed.
  --details        Include private names, record IDs, candidates and relationship rows.
                   Default: aggregate counts only, not guaranteed anonymous.
  --check          Exit 1 for changes/excluded edges, or if no mapping supplied.
  --help, -h       Print help.
 
Read-only, offline, UTF-8 files up to 20 MiB each (engine limits may be stricter).
Exit 0: completed; 1: review required (--check); 2: invalid input.
`;
function readUtf8(file){
 const info=statSync(file);
 if(!info.isFile()||info.size>LIMIT)throw Error('Unsupported input size');
 const bytes=readFileSync(file);
 if(bytes.length>LIMIT)throw Error('Unsupported input size');
 return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}
function main(args=process.argv.slice(2)){
 let options,positionals;
 try{({values:options,positionals}=parseArgs({args,options:{mapping:{type:'string'},details:{type:'boolean'},check:{type:'boolean'},help:{type:'boolean',short:'h'}},strict:true,allowPositionals:true}));}
 catch{console.error('Invalid arguments. Use --help.');return 2;}
 if(options.help){console.log(help);return 0;}
 if(positionals.length!==2){console.error('Provide BEFORE and AFTER GEDCOM files. Use --help.');return 2;}
 let result,mapping,report;
 try{
   result=M.analyze(readUtf8(positionals[0]),readUtf8(positionals[1]));
   mapping=options.mapping?M.importMapping(result,readUtf8(options.mapping)):[];
   report=M.auditConfirmed(result,mapping);
 }catch{console.error('Review failed: input, format, size or mapping is invalid.');return 2;}
 const candidates=result.suggestions.reduce((n,x)=>n+x.candidates.length,0);
 const output={
   summary:{...report.summary,beforePeople:result.beforePeople.length,afterPeople:result.afterPeople.length,peopleWithSuggestions:result.suggestions.filter(x=>x.candidates.length>0).length,candidateSuggestions:candidates},
   note:'Candidate scores are heuristics. Only explicitly reviewed identities are compared; excluded relationships are unresolved, not changes.'
 };
 if(options.details)Object.assign(output,{analysis:result,mapping,report});
 console.log(JSON.stringify(output,null,2));
 return options.check&&(!options.mapping||report.summary.added||report.summary.removed||report.summary.excludedBefore||report.summary.excludedAfter||!report.summary.confirmed)?1:0;
}
if(require.main===module)process.exitCode=main();
module.exports={main};
