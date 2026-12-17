const Home =()=>{
const navigate=useNavigate()
const handle=()=>{
  navigate ("/product")
}
    return(<>
    
    
     <h1>
        Welcome to Our Website
     </h1>

     <button onClick={handle}>Buy Now </button>
    </>)


}
export default Home 