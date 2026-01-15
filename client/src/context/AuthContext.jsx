import React, { createContext, useContext, useState, useEffect } from 'react';
import { adminAPI, teacherAPI, studentAuthAPI } from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [adminAuthenticated, setAdminAuthenticated] = useState(false);
    const [teacherAuthenticated, setTeacherAuthenticated] = useState(false);
    const [studentAuthenticated, setStudentAuthenticated] = useState(false);
    const [teacherInfo, setTeacherInfo] = useState(null);
    const [studentInfo, setStudentInfo] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Check for existing tokens on mount
        const checkAuth = async () => {
            const adminToken = localStorage.getItem('adminToken');
            const teacherToken = localStorage.getItem('teacherToken');
            const studentToken = localStorage.getItem('studentToken');
            const savedTeacherInfo = localStorage.getItem('teacherInfo');
            const savedStudentInfo = localStorage.getItem('studentInfo');

            if (adminToken) {
                try {
                    await adminAPI.verify();
                    setAdminAuthenticated(true);
                } catch (error) {
                    localStorage.removeItem('adminToken');
                }
            }

            if (teacherToken && savedTeacherInfo) {
                setTeacherAuthenticated(true);
                setTeacherInfo(JSON.parse(savedTeacherInfo));
            }

            if (studentToken && savedStudentInfo) {
                try {
                    await studentAuthAPI.verify();
                    setStudentAuthenticated(true);
                    setStudentInfo(JSON.parse(savedStudentInfo));
                } catch (error) {
                    localStorage.removeItem('studentToken');
                    localStorage.removeItem('studentInfo');
                }
            }

            setLoading(false);
        };

        checkAuth();
    }, []);

    // Admin functions
    const adminLogin = async (password) => {
        try {
            const response = await adminAPI.login(password);
            localStorage.setItem('adminToken', response.data.token);
            setAdminAuthenticated(true);
            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: error.response?.data?.error || 'Login failed'
            };
        }
    };

    const adminLogout = () => {
        localStorage.removeItem('adminToken');
        setAdminAuthenticated(false);
    };

    // Teacher functions
    const teacherLogin = async (user_id, password, course_id) => {
        try {
            const response = await teacherAPI.login(user_id, password, course_id);
            localStorage.setItem('teacherToken', response.data.token);
            localStorage.setItem('teacherInfo', JSON.stringify(response.data.teacher));
            setTeacherAuthenticated(true);
            setTeacherInfo(response.data.teacher);
            return { success: true, teacher: response.data.teacher };
        } catch (error) {
            return {
                success: false,
                error: error.response?.data?.error || 'Login failed'
            };
        }
    };

    const teacherLogout = () => {
        localStorage.removeItem('teacherToken');
        localStorage.removeItem('teacherInfo');
        setTeacherAuthenticated(false);
        setTeacherInfo(null);
    };

    // Student functions
    const studentSignup = async (data) => {
        try {
            const response = await studentAuthAPI.signup(data);
            localStorage.setItem('studentToken', response.data.token);
            localStorage.setItem('studentInfo', JSON.stringify(response.data.student));
            setStudentAuthenticated(true);
            setStudentInfo(response.data.student);
            return { success: true, student: response.data.student };
        } catch (error) {
            return {
                success: false,
                error: error.response?.data?.error || 'Signup failed'
            };
        }
    };

    const studentLogin = async (email, password) => {
        try {
            const response = await studentAuthAPI.login(email, password);
            localStorage.setItem('studentToken', response.data.token);
            localStorage.setItem('studentInfo', JSON.stringify(response.data.student));
            setStudentAuthenticated(true);
            setStudentInfo(response.data.student);
            return { success: true, student: response.data.student };
        } catch (error) {
            return {
                success: false,
                error: error.response?.data?.error || 'Login failed'
            };
        }
    };

    const studentLogout = () => {
        localStorage.removeItem('studentToken');
        localStorage.removeItem('studentInfo');
        setStudentAuthenticated(false);
        setStudentInfo(null);
    };

    const value = {
        // Admin
        adminAuthenticated,
        adminLogin,
        adminLogout,
        // Teacher
        teacherAuthenticated,
        teacherInfo,
        teacherLogin,
        teacherLogout,
        // Student
        studentAuthenticated,
        studentInfo,
        studentSignup,
        studentLogin,
        studentLogout,
        // General
        loading
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;
