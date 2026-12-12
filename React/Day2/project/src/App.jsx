
import Navbar from "./components/Navbar"
import Student from "./components/Student"
import  Welcome from  "./components/Welcome"
import { Route, Routes } from "react-router-dom"
import Home from "./Pages/Home"
import About from "./Pages/About"
import Contact from "./Pages/Contact"
import Footer from "./Pages/Footer"

const App =()=>{
  return(<>
<Navbar/>
<Routes>
<Route path="/" element={<Home/>}/>
<Route path ="/about"  element={<About/>}/>
<Route path="/contact" element = {<Contact/>} />

</Routes>
  
  
  < Welcome/>
  <Student/>
<Footer/>

  
  
  </>)
  
  
  
  
  

  
}
export default App