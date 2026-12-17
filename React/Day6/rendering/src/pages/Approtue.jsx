import { Route, Routes } from "react-router-dom"
import Product from "./Product"
import Home from "./Home"

const Approtue =()=>{
    return (<>
    
    <Routes>
<Route path="/" element={<Home/>}/>
<Route path="/Product" element={<Product/>}/>



    </Routes>
    
    </>)


}
export default Approtue