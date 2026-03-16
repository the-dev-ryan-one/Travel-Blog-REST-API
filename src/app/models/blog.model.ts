
import Logger from "../../config/logger";
import {getPool} from "../../config/db";
import {ResultSetHeader, RowDataPacket} from "mysql2";

const getBlogComments = async(blogId: string) : Promise<any[]> => {

    Logger.info("getting blog comments");
    const conn = await getPool().getConnection();

    const query = `
    SELECT blog_comments.*, user.first_name, user.last_name
    FROM blog_comments
    JOIN user ON blog_comments.user_id = user.id
    WHERE blog_comments.blog_id = ?
    ORDER BY blog_comments.timestamp DESC
    `;

    const [ queryResult ] = await conn.query<RowDataPacket[]>( query , [blogId] );

    conn.release();

    return queryResult.map((element) => ({

        commentId: element.id,
        commenterId: element.user_id,
        commenterFirstName: element.first_name,
        commenterLastName: element.last_name,
        comment: element.comment,
        timestamp: element.timestamp,
        parentId: element.parent_id

    }));

}


const getCategories = async() : Promise<any[]> => {

    Logger.info("Getting all blog comments");
    const conn = await getPool().getConnection();

    try {

        const query = "select * from category";

        const [rows] = await conn.query<RowDataPacket[]>(query);
        conn.release();

        return rows.map((row) => ({

            categoryId: row.id,
            name: row.name

        }));

    } finally {
        conn.release();
    }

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

const checkBlogIdExistsHelper = async(blogId : string) : Promise<boolean> => {

    Logger.info("chekcing blog exists");
    const conn = await getPool().getConnection();

    const userIdExistsQuery = "SELECT * FROM blog WHERE id = ?";
    const [userIdExistsQueryResult] = await conn.query<RowDataPacket[]>(userIdExistsQuery, [blogId]);

    conn.release();

    if (userIdExistsQueryResult.length > 0) {
        return true;
    } else {
        return false;
    }
}


export {getCategories , getCities , getReactions, checkBlogIdExistsHelper, getBlogComments}

