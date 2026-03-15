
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

const getReactions = async(blogId : string) : Promise<any[]> => {

    Logger.info("Get all the reactions for a blog");
    const conn = await getPool().getConnection();
    const query = "SELECT user_id, reaction FROM blog_reactions WHERE blog_id = ? ORDER BY user_id DESC";

    const [queryResult] = await conn.query<RowDataPacket[]>(query, [blogId]);
    conn.release();

    const toReturn = queryResult.map(
        (element) => ({
            userId: element.user_id,
            reaction: element.reaction
        })
    );

    return toReturn;

}

const checkBlogIdExistsHelper = async(userId : string) : Promise<boolean> => {

    Logger.info("chekcing blog exists");
    const conn = await getPool().getConnection();

    const userIdExistsQuery = "SELECT * FROM blog WHERE id = ?";
    const [userIdExistsQueryResult] = await conn.query<RowDataPacket[]>(userIdExistsQuery, [userId]);

    conn.release();

    if (userIdExistsQueryResult.length > 0) {
        return true;
    } else {
        return false;
    }
}


export {getCategories , getCities , getReactions, checkBlogIdExistsHelper}

