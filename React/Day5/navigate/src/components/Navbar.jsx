
import { NavLink } from "react-router-dom"

const Navbar = () => {
    return (
        <>
            <div className="bg-sky-700 text-white flex justify-between p-5">

                <h1 className="text-2xl font-bold">
                    Student Management
                </h1>

                <div className="flex gap-8">

                    <NavLink to="/" className={({isActive}) =>
                        isActive ? "text-yellow-300 font-bold" : "hover:text-yellow-300"
                    }>
                        Home
                    </NavLink>

                    <NavLink to="/Student" className={({isActive}) =>
                        isActive ? "text-yellow-300 font-bold" : "hover:text-yellow-300"
                    }>
                        Students
                    </NavLink>

                    <NavLink to="/About" className={({isActive}) =>
                        isActive ? "text-yellow-300 font-bold" : "hover:text-yellow-300"
                    }>
                        About
                    </NavLink>

                    <NavLink to="/Contact" className={({isActive}) =>
                        isActive ? "text-yellow-300 font-bold" : "hover:text-yellow-300"
                    }>
                        Contact
                    </NavLink>

                </div>
            </div>
        </>
    )
}

export default Navbar
