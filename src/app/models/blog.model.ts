
import Logger from "../../config/logger";
import {getPool} from "../../config/db";
import {ResultSetHeader, RowDataPacket} from "mysql2";




const getCategories = async() : Promise<any[]> => {

    Logger.info("");
    const conn = await getPool().getConnection();
    const query = "select * from category";

    const [ rows ] = await conn.query<RowDataPacket[]>( query );
    conn.release();

    return rows.map((row) => ({

        categoryId : row.id,
        name : row.name

    }));

}

const getCities = async() : Promise<any[]> => {

    Logger.info("Get all blog cities");
    const conn = await getPool().getConnection();
    const query = "select * from city";

    const [ rows ] = await conn.query<RowDataPacket[]>( query );
    conn.release();

    return rows.map((row) => ({

        cityId : row.id,
        name : row.name

    }));

}

export {getCategories , getCities}

