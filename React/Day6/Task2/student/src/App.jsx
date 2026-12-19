
import { Routes, Route, Navigate } from "react-router-dom";
import Student from "./component/Student";

const App = () => {

    return (
        <>

            <Routes>

                <Route path="/" element={<Navigate to="/student/101" />} />

                <Route path="/student/:id" element={<Student />} />

            </Routes>

        </>
    );
};

export default App;
