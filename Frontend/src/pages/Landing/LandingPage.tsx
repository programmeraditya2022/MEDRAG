import {Link} from 'react-router-dom'
import {ArrowRight, ArrowUpRight, Moon, Sun} from 'lucide-react'
import {StillLife} from '../../components/layout/StillLife'
import {MedragLogo} from '../../components/layout/MedragLogo'
import {useApp} from '../../context/AppContext'

const features=[
 ['prescription','Read a prescription','Review medicine names and instructions from a sample scan.'],
 ['verification','Check the packaging','Compare the label with the prescription, then review any differences.'],
 ['assistant','Ask a question','Explore spoken and written questions in Hindi and English.'],
 ['refills','Plan a refill','See the remaining supply alongside your reminders.'],
 ['caregiver','Involve a caregiver','Explore sharing options and review who can see your information.'],
 ['settings','Make it easier to read','Adjust text size, contrast and spoken prompts.']
]
export function LandingPage(){
 const {theme,toggleTheme}=useApp()
 return <div className="mr-public">
 <header><Link to="/"><MedragLogo/></Link><nav><a href="#features">How it works</a><Link to="/research">Research</Link>
 <button aria-label="Toggle theme" onClick={toggleTheme}>{theme==='light'?<Moon/>:<Sun/>}</button><Link className="mr-quiet" to="/login">Sign in</Link></nav></header>
 <main>
 <section className="mr-lead"><div>
 <div className="mr-kicker">Medication journal</div>
 <h1>What’s next <br/>for <em>today?</em></h1>
 <p>Keep your prescription, daily reminders and refill dates together. Check what you’ve logged and see what’s coming up.</p>
 <div className="mr-inline"><Link className="mr-action" to="/dashboard">Explore the demo <ArrowRight/></Link><Link to="/assistant">Ask Medrag <ArrowUpRight/></Link></div>
 <small>Research preview · Sample records only</small>
 </div><StillLife/></section>
 <section id="features"><h2>From the prescription to your daily routine</h2>
 <div className="mr-features">{features.map(([route,title,desc],i)=><Link key={route} to={'/'+route}><span>0{i+1}</span><div><h3>{title}</h3><p>{desc}</p></div><ArrowUpRight/></Link>)}</div></section>
 </main>
 <footer>Educational prototype. Verify medicine instructions with a pharmacist or doctor.<Link to="/research">About the research →</Link></footer></div>
}
