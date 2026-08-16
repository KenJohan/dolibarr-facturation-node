import axios from "axios";


const SQLITE_URL =
    import.meta.env.VITE_SQLITE_API_URL ||
    "http://localhost:3001/api";


const sqliteApi = axios.create({

    baseURL: SQLITE_URL,

    timeout:30000,

    headers:{
        Accept:"application/json",
        "Content-Type":"application/json"
    }

});



sqliteApi.interceptors.request.use(
    config=>{

        console.log(
            `[SQLITE ${config.method.toUpperCase()}]`,
            config.url
        );

        return config;

    }
);



sqliteApi.interceptors.response.use(

    response=>response,

    error=>{

        console.error(
            "Erreur SQLite API",
            error.response?.data || error.message
        );

        return Promise.reject(error);

    }

);



export const sqliteGet = async(url)=>{

    const {data}=await sqliteApi.get(url);

    return data;

};



export const sqlitePost = async(url,body)=>{

    const {data}=await sqliteApi.post(url,body);

    return data;

};



export const sqlitePut = async(url,body)=>{

    const {data}=await sqliteApi.put(url,body);

    return data;

};



export const sqliteDelete = async(url)=>{

    const {data}=await sqliteApi.delete(url);

    return data;

};



export default sqliteApi;