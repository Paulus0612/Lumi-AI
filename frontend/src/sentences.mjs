export function sentences(line){
  return line.replace(/[“”]/g,'').split(/(?<=[.!?])\s+/)
}
