/* Original vector still life. No external image requests. */
import {useContext} from "react"
import {Locale} from "../../live/locale"
export function StillLife(){
 const lang=useContext(Locale)
 return <svg viewBox="0 0 560 480" className="mr-art" aria-hidden="true">
 <defs>
  <pattern id="linen" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 0H24M0 0V24" stroke="#dcead9" strokeWidth="3" opacity=".45"/></pattern>
  <pattern id="glass" width="7" height="8" patternUnits="userSpaceOnUse"><path d="M0 0V8" stroke="#d7f0d1" strokeWidth="3" opacity=".22"/></pattern>
  <pattern id="dots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".75" fill="#835123" opacity=".36"/></pattern>
  <clipPath id="field"><rect width="560" height="480" rx="22"/></clipPath>
 </defs>
 <g clipPath="url(#field)">
 <rect width="560" height="480" fill="#c2d7bf"/><circle fill="#f8e5ac" cx="145" cy="117" r="77"/>
 <path d="M0 156Q180 72 340 172T560 112V345H0" fill="#92b399"/>
 <path d="M0 237Q291 208 560 64V346H0" fill="#65957c"/>
 <path d="M0 223Q105 185 227 245L560 193V360H0" fill="#376e59"/>
 <path d="M0 0h30v304H0M260 0h16v304h-16M0 173h560v14H0" fill="#f5efdc"/>
 <path d="M0 290h560v190H0" fill="#e9dfc6"/><path d="M0 290h560v17H0" fill="#fff8e9"/>
 <path d="M0 480V346l456-37 104 24v147" fill="#afc9aa"/><path d="M0 480V346l456-37 104 24v147" fill="url(#linen)"/>
 <ellipse cx="447" cy="332" rx="140" ry="14" fill="#759b83"/>
 <g fill="none" stroke="#1a483a" strokeWidth="4">
 <path d="M420 278Q392 73 306 64M424 262Q407 94 453 5M425 264Q470 117 555 110"/>
 </g>
 <g fill="#144d3d">
 <path d="M375 140Q279 145 293 74Q357 89 375 140M382 152Q333 53 382 26Q413 71 382 152"/>
 <path d="M436 76Q457 2 526 28Q496 85 436 76M422 148Q437 61 508 82Q492 141 422 148"/>
 <path d="M450 203Q535 139 555 189Q542 221 450 203M477 161Q516 70 567 102Q547 149 477 161"/>
 <path d="M410 219Q321 226 312 165Q374 146 410 219"/>
 </g>
 <path d="M373 211h92v34q68 62 11 89H364q-48-41 9-89z" fill="#205b4a"/>
 <path d="M373 211h92v34q68 62 11 89H364q-48-41 9-89z" fill="url(#glass)"/>
 <ellipse cx="419" cy="211" rx="46" ry="5" fill="#3c8169"/>
 <ellipse cx="243" cy="403" rx="196" ry="20" fill="#57775d" opacity=".45"/>
 <g transform="rotate(-7 220 265)">
 <rect x="84" y="161" width="232" height="231" rx="18" fill="#173f36"/>
 <rect x="74" y="149" width="233" height="233" rx="17" fill="#fffbef"/>
 <path d="M74 197h233" stroke="#cbc9b7" strokeWidth="2"/>
 {[110,145,180,215,250,285].map(x=><path key={x} d={'M'+x+' 141v23'} stroke="#223d34" strokeWidth="9" strokeLinecap="round"/>)}
 <text x="103" y="242" fill="#183f35" fontFamily="Georgia,serif" fontSize="37">{lang==="hi"?"आज":"Today"}</text>
 {[270,310,350].map((y,i)=><g key={y}>
 <circle cx="116" cy={y} r="11" fill={i===2?'none':'#23775b'} stroke="#23775b" strokeWidth="2"/>
 {i!==2&&<path d={'M110 '+y+'l5 5 8-10'} stroke="#fff" strokeWidth="3" fill="none"/>}
 <path d={'M144 '+y+'h'+(i===0?93:122)} stroke="#adbaa9" strokeWidth="8" strokeLinecap="round"/></g>)}
 </g>
 <ellipse cx="393" cy="415" rx="116" ry="12" fill="#466c53" opacity=".55"/>
 <path d="M419 311C517 277 509 405 425 382" stroke="#fff8e7" fill="none" strokeWidth="20"/>
 <path d="M282 289h159l-8 93q-2 40-72 40t-72-40z" fill="#e8a744"/>
 <path d="M370 291h71l-8 91q-3 36-72 40q47-28 9-131" fill="url(#dots)"/>
 <ellipse cx="361" cy="289" rx="80" ry="19" fill="#fff3dc"/><ellipse cx="361" cy="291" rx="71" ry="13" fill="#794125"/>
 <path d="M292 339q74 25 145 0M293 350q74 25 143 0" stroke="#fff2d4" strokeWidth="5" fill="none"/>
 <g transform="translate(150 400) rotate(8)"><rect width="115" height="47" rx="7" fill="#f9fbec" stroke="#6d9480"/>
 {[18,44,70,96].map(x=><g key={x}><circle cx={x} cy="24" r="11" fill="#ced5c6"/><circle cx={x-2} cy="21" r="9" fill="white"/><path d={'M'+(x-7)+' 26l10-10'} stroke="#c3cabc"/></g>)}</g>
 </g></svg>
}
