import { Route, Routes } from "react-router-dom"
import About from "./page/About"
import Contact from "./page/Contact"
import Student from "./page/Student"
import Navbar from "./components/Navbar"
import Home from "./page/Home"


const App =()=>{
return(<>

<Navbar/>
<Routes>

  <Route path="/" element={<Home/>}/>
  <Route path="About" element={< About/>}/>
  <Route path="Contact" element={<Contact/>}/>
  <Route  path="Student" element={< Student/>}/>
</Routes>
</>)
  
}
export default App