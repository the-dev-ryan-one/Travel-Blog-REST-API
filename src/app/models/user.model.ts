
import Logger from "../../config/logger";
import {getPool} from "../../config/db";
import {ResultSetHeader, RowDataPacket} from "mysql2";

const registerUser = async( firstName: string , lastName: string, userEmail : string , passwordHash : string) : Promise<ResultSetHeader> => {

    Logger.info("registering user");
    const conn = await getPool().getConnection();
    const query = "INSERT INTO user (email, first_name , last_name, password ) VALUES (?,?,?,?) ";

    const [result] = await conn.query<ResultSetHeader>(query , [userEmail, firstName , lastName, passwordHash]);
    console.log("%%%%%: ", result);


    conn.release();
    return result;

}

const loginUser = async( userEmail: string , userPassword: string ) : Promise<RowDataPacket[]> => {

    Logger.info("Logging in user");

    const conn = await getPool().getConnection();
    const query = "SELECT * FROM user WHERE email = ?";
    const [queryResult] = await conn.query<RowDataPacket[]>(query , [userEmail]);

    conn.release();

    return queryResult;

}

const updateAuthToken = async(email : string , token: string): Promise<void> => {

    const conn = await getPool().getConnection();
    const query = "UPDATE user SET auth_token = ? WHERE email = ?";
    const [result] = await conn.query<ResultSetHeader>(query , [token , email]);

    Logger.info(`Rows affected: ${result.affectedRows}`); // add this
    conn.release();
}

const logoutUser  = async(token: string): Promise<number> => {

    const conn = await getPool().getConnection();
    const query = "UPDATE user SET auth_token = NULL WHERE auth_token = ?";
    const [result] = await conn.query<ResultSetHeader>(query , [token]);

    conn.release();

    return result.affectedRows;
}

const viewUserDetails = async(userId: number): Promise<RowDataPacket[]> => {

    const conn = await getPool().getConnection();

    const query =  "SELECT email, first_name, last_name FROM user WHERE id = ?";

    const [result] = await conn.query<RowDataPacket[]>(query , [userId]);

    conn.release();

    return result;
}

const getuserSeries = async(userId: string): Promise<RowDataPacket[]> => {

    const conn = await getPool().getConnection();

    const query =  "SELECT DISTINCT series FROM blog WHERE creator_id = ? AND series IS NOT NULL ORDER BY series DESC";

    const [result] = await conn.query<RowDataPacket[]>(query , [userId]);

    console.log(result)

    let toReturn = [];

   for (const row of result) {
     toReturn.push(row.series);
   };

    return toReturn;
}

const getUserIdFromToken = async(tokenToFind: string): Promise<number|null> => {

    Logger.info("Getting User Id from token");

    const conn = await getPool().getConnection();

    try {

        const query = "SELECT id FROM user WHERE auth_token = ?";

        const [queryResult] = await conn.query<RowDataPacket[]>(query , [tokenToFind] );

        if (queryResult.length > 0) {
            return queryResult.pop().id;
        } else {
            return null;
        }

    } finally {
        conn.release();
    }

};

const fetchHashedUserPassword = async(userId: number): Promise<any> => {

    Logger.info("fetching user password");
    const conn = await getPool().getConnection();

    try {

        const query = "SELECT password FROM user WHERE id = ?";

        const [queryResult] = await conn.query<RowDataPacket[]>(query , [userId] );

        return queryResult.pop().password;

    } finally {
        conn.release();
    }

};

const checkIfEmailAlreadyExists = async (inputEmail: string): Promise<any> => {

    Logger.info("email check");
    const conn = await getPool().getConnection();

    try {

        const query = "SELECT * FROM user WHERE email = ?";
        const [queryResult] = await conn.query<RowDataPacket[]>(query, [inputEmail]);

        if (queryResult.length === 0) {
            return false;
        } else {
            return true;
        }

    } finally {
        conn.release();
    }

};

const updateUserDetails = async(sqlClauses: string[], sqlValues: string[], inputUserId: number): Promise<any> => {

    Logger.info("Updating User Details");
    const conn = await getPool().getConnection();

    try {

        const query = `UPDATE user SET ${sqlClauses.join(', ')} WHERE id = ?`;
        const [queryResult] = await conn.query<ResultSetHeader>(query , sqlValues.concat(inputUserId.toString()) );

        return queryResult.affectedRows;

    } finally {
        conn.release();
    }

};

const getUserImageExecute = async(inputUserId: number): Promise<any> => {

    Logger.info("getting user image");
    const conn = await getPool().getConnection();

    try {

        const query = `select image_filename from user where id = ?`;
        const [queryResult] = await conn.query<RowDataPacket[]>(query , [inputUserId] );

        if (queryResult.length === 0) {
            return null;
        } else {
            return queryResult[0].image_filename;
        }

    } finally {
        conn.release();
    }

};

const deleteUserImageExecute = async(inputUserId: number): Promise<number> => {

    Logger.info("deleting user image");
    const conn = await getPool().getConnection();

    try {

        const query = `UPDATE user SET image_filename = NULL WHERE id = ?`;
        const [queryResult] = await conn.query<ResultSetHeader>(query , [inputUserId] );

        return queryResult.affectedRows;

    } finally {
        conn.release();
    }

};

const updateUserImage = async(inputUserId: number , newImageFileName: string ): Promise<any> => {

    Logger.info("getting user image");
    const conn = await getPool().getConnection();

    try {

        const query = "UPDATE user SET image_filename = ? WHERE id = ?";
        const [queryResult] = await conn.query<ResultSetHeader>(query , [newImageFileName, inputUserId] );

        return;

    } finally {
        conn.release();
    }

};



export {updateUserImage, deleteUserImageExecute, getUserImageExecute, registerUser , loginUser, updateAuthToken, logoutUser, viewUserDetails, getuserSeries, getUserIdFromToken, fetchHashedUserPassword, checkIfEmailAlreadyExists, updateUserDetails };