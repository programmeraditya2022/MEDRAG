import { AudioLines } from 'lucide-react'

type Size = 'sm'|'md'|'lg'|'xl'
export function MedragLogo({size='md',className='',showSubtitle=false}:{size?:Size,className?:string,showSubtitle?:boolean}){
  return <span className={'mr-brand mr-'+size+' '+className}>
    <svg viewBox="0 0 40 40" width="37" height="37" aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#165a47"/>
      <path fill="white" d="M16 6h8v10h10v8H24v10h-8V24H6v-8h10z"/>
      <path d="M20 20Q20 6 34 6Q34 20 20 20" fill="#e9ba68"/>
    </svg>
    <span>Medrag{showSubtitle&&<small>Medication care</small>}</span>
  </span>
}
export function AIAssistantAvatar({size='md'}:{size?:Size,active?:boolean}){
 return <span className="mr-avatar"><AudioLines size={size==='sm'?17:24}/></span>
}
