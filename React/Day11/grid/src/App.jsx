
import {useState} from "react"


const App =()=>{
 const [one,setOne]=useState({Username:"",Useremail:"",Userage:""}) 
 const [arr,setArr]=useState([])

 const click=(e)=>{ 
e.preventdefault()


const two=[...setone]


 }
  return(<>
  
  
  <form>
<input type="text" name="UserName" placeholder="Enter your name" onChange={click} value={one.Username} /> 
<input type="text" name="UserName" placeholder="Enter your name" onChange={click} value={one.Useremail} /> 
<input type="text" name="UserName" placeholder="Enter your name" onChange={click} value={one.Userage} /> 




  </form>
  
  
  </>)


}
export default App