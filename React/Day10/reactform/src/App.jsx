import { useState } from "react"

const App = () => {

  const [mydata, SetMydata] = useState({Username: "",Userage: "",userEmail: ""})






  const handlechange = (e) => {SetMydata({...mydata,[e.target.name]: e.target.value})
  }

  const handlesubmit = (e) => {e.preventDefault()
  }

  return (
    <>
      <form onSubmit={handlesubmit}>
    <input type="text"name="Username"  onChange={handlechange} placeholder="Enter Your Name"/>
        <input type="number"name="Userage"onChange={handlechange}placeholder="Enter Your Age"/>

        <input type="email" name="userEmail" onChange={handlechange} placeholder="Enter Your Email"/>
         <input type="email" name="userEmail" onChange={handlechange} placeholder="Enter Your Dep"/>
<button type="submit">Submit</button>

      </form>

      <div>
        <h2>{mydata.Username}</h2>
        <h2>{mydata.Userage}</h2>
        <h3>{mydata.userEmail}</h3>

        <button>Edit</button>
      </div>
    </>
  )
}

export default App
