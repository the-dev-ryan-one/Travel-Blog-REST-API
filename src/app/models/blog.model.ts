
import Logger from "../../config/logger";
import {getPool} from "../../config/db";
import {ResultSetHeader, RowDataPacket} from "mysql2";

const getBlogComments = async(blogId: number) : Promise<any[]> => {

    Logger.info("getting blog comments");
    const conn = await getPool().getConnection();

    console.log("&&&&&&", blogId);

    const query = `
    SELECT blog_comments.*, user.first_name, user.last_name
    FROM blog_comments
    JOIN user ON blog_comments.user_id = user.id
    WHERE blog_comments.blog_id = ?
    ORDER BY blog_comments.timestamp DESC
    `;

    const [queryResult] = await conn.query<RowDataPacket[]>( query , [blogId] );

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

const getReactions = async(blogId : number) : Promise<any[]> => {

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

const checkBlogIdExistsHelper = async(blogId : number) : Promise<boolean> => {

    Logger.info("checking blog exists");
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

const getSpecificReaction = async (blogId: number, userId: string): Promise<any[]> => {

    Logger.info("Getting specific blog reaction");
    const conn = await getPool().getConnection();

    try {

        const query = "SELECT reaction FROM blog_reactions WHERE blog_id = ? AND user_id = ?";
        const [queryResult] = await conn.query<RowDataPacket[]>(query, [blogId, userId]);

        if (queryResult.length === 0) {
            return null;
        } else {
            return queryResult;
        }

    } finally {
        conn.release();
    }

}

const deleteReaction = async(blogId : number , userId: number) : Promise<number> => {

    Logger.info("deleting blog reaction");
    const conn = await getPool().getConnection();

    try {

        const query = "DELETE FROM blog_reactions WHERE blog_id = ? AND user_id = ?";
        const [queryResult] = await conn.query<ResultSetHeader>(query, [blogId, userId]);

        return queryResult.affectedRows;

    } finally {
        conn.release();
    }

}

const getUserIdOfBlogCreator= async(blogId : number): Promise<any> => {

    Logger.info("getting ID of blog creator");
    const conn = await getPool().getConnection();

    try {

        const query = "SELECT creator_id FROM blog WHERE id = ? ";
        const [queryResult] = await conn.query<RowDataPacket[]>(query, [blogId]);

        return queryResult.pop().creator_id;

    } finally {
        conn.release();
    }
}

const reactToBlogExecute = async (blogId: number, userId: number, reaction: string , updateFlag: boolean): Promise<any> => {

    Logger.info("reacting to blog");
    const conn = await getPool().getConnection();

    try {

        if (updateFlag) {
            const query = "UPDATE blog_reactions SET reaction = ? WHERE blog_id = ? AND user_id = ?";
            const [queryResult] = await conn.query<ResultSetHeader>(query, [reaction, blogId, userId]);
            return queryResult.affectedRows;
        } else {
            const query = "INSERT INTO blog_reactions (blog_id, user_id, reaction) VALUES (?, ?, ?)";
            const [queryResult] = await conn.query<ResultSetHeader>(query, [blogId, userId, reaction]);
            return queryResult.affectedRows;
        }

    } finally {
        conn.release();
    }

}

const doesSeriesAlreadyExists = async (seriesStringToCheck: string , currentUserId: number): Promise<boolean> => {

    Logger.info("checking if series exists already");
    const conn = await getPool().getConnection();

    try {
            const query = "SELECT * from blog WHERE LOWER(series) = LOWER(?) AND creator_id != ?";
            const [queryResult] = await conn.query<RowDataPacket[]>(query, [seriesStringToCheck, currentUserId]);

            if (queryResult.length === 0) {
                return false;
            } else {
                return true;
            }

    } finally {
        conn.release();
    }

}

const addBlogExecute  = async (requestBodyBlogObject: any , userId: string): Promise<number> => {

    Logger.info("adding blog post");
    const conn = await getPool().getConnection();

    const title = String(requestBodyBlogObject['title']);
    const description = String(requestBodyBlogObject['description']);

    let series;
    if (requestBodyBlogObject['series']) {
        series = String(requestBodyBlogObject['series']);
    } else {
        series = null;
    }
    // const series = String(requestBodyBlogObject['series']) ?? null;
    const cityId = Number(requestBodyBlogObject['cityId']);
    const categoryIds = requestBodyBlogObject['categoryIds'] as number[];

    try {
        const query = "INSERT INTO blog (title, description, series, city_id, creator_id , creation_date) VALUES (?, ?, ?, ?, ?, NOW())";
        const [queryResult] = await conn.query<ResultSetHeader>(query, [title, description, series, cityId, userId]);
        const blogId = queryResult.insertId;

        let categoryId;
        for (categoryId of categoryIds) {
            const query2 = "INSERT INTO blog_categories (blog_id, category_id) VALUES (?, ?)";
            const [query2Result] = await conn.query<ResultSetHeader>(query2, [blogId, categoryId]);
        }

        return blogId as number;

    } finally {
        conn.release();
    }

}

const deleteBlogExecute = async (inputBlogId: number): Promise<number> => {

    Logger.info("deleting blog");
    const conn = await getPool().getConnection();

    try {
        const query = "DELETE FROM blog WHERE id = ?";
        const [queryResult] = await conn.query<ResultSetHeader>(query, [inputBlogId]);

        return queryResult.affectedRows;

    } finally {
        conn.release();
    }

}

const commentParentIdIsNull = async (inputBlogId: number): Promise<boolean> => {

    Logger.info("checking parent id of comment");
    const conn = await getPool().getConnection();

    try {
        const query = "SELECT parent_id FROM blog_comments WHERE id = ?";
        const [queryResult] = await conn.query<RowDataPacket[]>(query, [inputBlogId]);

        if (queryResult[0].parent_id === null) {
            return true;
        } else {
            return false;
        }

    } finally {
        conn.release();
    }

}

const addCommentToBlogExecute  = async (inputBlogId: number , comment: string, parentId: number, commenterUserId: string): Promise<any> => {

    Logger.info("adding comment to blog");
    const conn = await getPool().getConnection();

    try {

        const query = "INSERT INTO blog_comments (parent_id, blog_id, user_id, comment) VALUES (?, ?, ?, ?)";
        const [queryResult] = await conn.query<ResultSetHeader>(query, [parentId, inputBlogId, commenterUserId, comment]);

        return queryResult.affectedRows;

    } finally {
        conn.release();
    }

}

const getBlogExecute  = async (blogToGet: number): Promise<any> => {

    Logger.info("getting a specific blog");
    const conn = await getPool().getConnection();

    const queriesList = ["SELECT * FROM blog WHERE id = ?",
        "SELECT first_name, last_name FROM user WHERE id = ?",
        "SELECT COUNT(*) AS numReactions FROM blog_reactions WHERE blog_id = ?",
        "SELECT COUNT(DISTINCT user_id) AS numberOfUniqueCommenters FROM blog_comments WHERE blog_id = ?",
        "SELECT category_id FROM blog_categories WHERE blog_id = ?"];

    try {
        let count = 0;
        let query;
        let queryResultList = [];
        for (query of queriesList) {
            count++;
            if (count === 2) {
                let [queryResult]: [RowDataPacket[], any] = await conn.query<RowDataPacket[]>(query, [queryResultList[0][0].creator_id] );
                queryResultList.push(queryResult);

            } else {
                let [queryResult] = await conn.query<RowDataPacket[]>(query, [blogToGet]);
                queryResultList.push(queryResult);
            }
        }

        const blogResults = queryResultList[0][0];
        const userResults = queryResultList[1][0];
        const reactionsResults = queryResultList[2][0];
        const commentersResults = queryResultList[3][0];
        const categoriesResults = queryResultList[4];

        const toReturn = {
            blogId: blogResults.id,
            title: blogResults.title,
            description: blogResults.description,
            series: blogResults.series,
            cityId: blogResults.city_id,
            creatorId: blogResults.creator_id,
            creationDate: blogResults.creation_date,
            creatorFirstName: userResults.first_name,
            creatorLastName: userResults.last_name,
            numReactions: reactionsResults.numReactions,
            numberOfUniqueCommenters: commentersResults.numberOfUniqueCommenters,
            categoryIds: categoriesResults.map((row: any) => row.category_id)
        };

        return toReturn;

    } finally {
        conn.release();
    }

}

const getBlogImageExecute  = async (inputBlogId: number): Promise<any> => {

    Logger.info("getting blog image");
    const conn = await getPool().getConnection();

    try {

        const query = "select image_filename from blog where id = ?";
        const [queryResult] = await conn.query<RowDataPacket[]>(query, [inputBlogId]);

        if (queryResult.length === 0) {
            return null;
        } else {
            return queryResult[0].image_filename;
        }

    } finally {
        conn.release();
    }

}

const updateBlogImage = async(inputBlogImage: number , newImageFileName: string ): Promise<any> => {

    Logger.info("updating Blog image");
    const conn = await getPool().getConnection();

    try {

        const query = "UPDATE blog SET image_filename = ? WHERE id = ?";
        const [queryResult] = await conn.query<ResultSetHeader>(query , [newImageFileName, inputBlogImage] );

        return;

    } finally {
        conn.release();
    }

};

const getSeriesOfBlog = async(inputBlogId: number): Promise<any> => {

    Logger.info("getting blog series");
    const conn = await getPool().getConnection();
    try {
        const query = "select series from blog where id = ?";
        const [queryResult] = await conn.query<RowDataPacket[]>(query , [inputBlogId] );

        if (queryResult.length === 0) {
            return null;
        } else {
            return queryResult[0]?.series ?? null;
        }

    } finally {
        conn.release();
    }
};

const updateBlogExecute  = async(sqlClauses: string[], sqlValues: any[], inputBlogId: number, categoryIdsList: number[]): Promise<any> => {

    Logger.info("Updating User Details");
    const conn = await getPool().getConnection();

    try {

        const query = `UPDATE blog SET ${sqlClauses.join(', ')} WHERE id = ?`;
        // const [queryResult] = await conn.query<ResultSetHeader>(query , sqlValues.concat(inputBlogId.toString()) );
        sqlValues.push(inputBlogId)
        const [queryResult] = await conn.query<ResultSetHeader>(query , sqlValues );

        if (categoryIdsList && categoryIdsList.length > 0) {
            const query2 = "DELETE FROM blog_categories WHERE blog_id = ?";
            await conn.query(query2, [inputBlogId]);

            let categoryId;
            for (categoryId of categoryIdsList) {

                const query3 = "INSERT INTO blog_categories (blog_id, category_id) VALUES (?, ?)";
                const [query2Result] = await conn.query<ResultSetHeader>(query3, [inputBlogId, categoryId]);
            }
        }

        return;

    } finally {
        conn.release();
    }

};

const blogSearch = async ( searchQuery: any , userId: number )=> {

    Logger.info("performing blog search");
    const conn = await getPool().getConnection();

    let query = `SELECT
        blog.id AS blogId,
        blog.title,
        blog.city_id AS cityId,
        blog.creator_id AS creatorId,
        user.first_name AS creatorFirstName,
        user.last_name AS creatorLastName,
        blog.series,
        blog.creation_date AS creationDate,
        COUNT(DISTINCT blog_reactions.reaction) AS numReactions,
        GROUP_CONCAT(DISTINCT blog_categories.category_id ORDER BY blog_categories.category_id ASC) AS categoryIds from blog
        JOIN user on blog.creator_id = user.id
        LEFT JOIN blog_reactions on blog.id = blog_reactions.blog_id
        LEFT JOIN blog_categories on blog.id = blog_categories.blog_id`

    // GROUP_CONCAT(DISTINCT blog_categories.category_id) AS categoryIds from blog

    const listOfConditionals = [];
    const searchParametersList = [];

    if (searchQuery.categoryIds) {
        query += ` JOIN blog_categories filterForBlogCat ON blog.id = filterForBlogCat.blog_id AND filterForBlogCat.category_id IN (?)`;
        searchParametersList.push(searchQuery.categoryIds);
    }

    if (searchQuery.q) {

        listOfConditionals.push("(blog.title LIKE ? OR blog.description LIKE ?)");
        searchParametersList.push(`%${searchQuery.q}%`, `%${searchQuery.q}%`);

    }
    //
    // if (searchQuery.categoryIds) {
    //
    //     listOfConditionals.push("blog_categories.category_id IN (?)");
    //     searchParametersList.push(searchQuery.categoryIds);
    // }

    if (searchQuery.cityIds) {
        listOfConditionals.push("blog.city_id IN (?)");
        searchParametersList.push(searchQuery.cityIds);

    }

    if (searchQuery.creatorId) {
        listOfConditionals.push("blog.creator_id = ?");
        searchParametersList.push(searchQuery.creatorId);
    }

    if (searchQuery.interactedByMe === "true") {
        const subquery = `(EXISTS (SELECT 1 FROM blog_reactions WHERE blog_reactions.blog_id = blog.id AND blog_reactions.user_id = ?)
        OR EXISTS (SELECT 1 FROM blog_comments WHERE blog_comments.blog_id = blog.id AND blog_comments.user_id = ?))`;
        listOfConditionals.push(subquery);
        searchParametersList.push(userId);
        searchParametersList.push(userId);

    }

    if (searchQuery.commenterId) {
        listOfConditionals.push(`EXISTS (SELECT 1 FROM blog_comments WHERE blog_comments.blog_id = blog.id AND blog_comments.user_id = ?)`);
        searchParametersList.push(searchQuery.commenterId);
    }

    console.log(listOfConditionals);

    if (listOfConditionals.length > 0) {
        query += ' WHERE ';


        for (let i=0 ; i < listOfConditionals.length ; i++) {
            query += listOfConditionals[i];
            if (i !==  listOfConditionals.length - 1) {
                query += ' AND ';
            }
        }

    }
    
    query += ' GROUP BY blog.id';

    if (searchQuery.numReactions) {
        query += ` HAVING COUNT(DISTINCT blog_reactions.reaction) >= ?`;
        searchParametersList.push(parseInt(searchQuery.numReactions));

    }
    
    const sortByDict: {[key: string] : string } = {
        'ALPHABETICAL_ASC':  'blog.title ASC',
        'ALPHABETICAL_DESC': 'blog.title DESC',
        'REACTIONS_ASC':     'COUNT(DISTINCT blog_reactions.reaction) ASC',
        'REACTIONS_DESC':    'COUNT(DISTINCT blog_reactions.reaction) DESC',
        'CREATED_ASC':       'blog.creation_date ASC',
        'CREATED_DESC':      'blog.creation_date DESC',
    }

    if (searchQuery.sortBy) {
        query += ` ORDER BY ${sortByDict[searchQuery.sortBy]} , blog.id DESC`;
    } else {
        query += ` ORDER BY blog.creation_date DESC, blog.id DESC`;
    }


    const [queryResult] = await conn.query<RowDataPacket[]>(query, searchParametersList);
    conn.release();

    let element;
    for (element of queryResult) {
        if (element.categoryIds) {
            element.categoryIds = element.categoryIds.split(",");
            element.categoryIds = element.categoryIds.map(Number).sort((x1: number, x2: number) => x1 - x2);
        } else {
            element.categoryIds = [];
        }
    }

    
    let toReturn = queryResult.map((element) => ({

        blogId: element.blogId,
        title: element.title,
        cityId: element.cityId,
        creationDate: element.creationDate,
        creatorId: element.creatorId,
        creatorFirstName: element.creatorFirstName,
        creatorLastName: element.creatorLastName,
        series: element.series,
        numReactions: element.numReactions,
        categoryIds: element.categoryIds,

    }));


    const pagStartIndex = parseInt(searchQuery.startIndex) || 0;
    if (searchQuery.count !== undefined) {
        const pagEndIndex = parseInt(searchQuery.count) + pagStartIndex;
        toReturn = toReturn.slice(pagStartIndex, pagEndIndex);
    } else {
        toReturn = toReturn.slice(pagStartIndex);
    }

    const toReturnFinal = {
        'blogs' : toReturn,
        count: queryResult.length
    };

    console.log(toReturnFinal);

    return toReturnFinal;

}

const checkCategoryIdInDb = async ( categoryId: any )=> {

    Logger.info("checking Category id exists");
    const conn = await getPool().getConnection();

    try {

        const query = "select * from category where id = ?";
        const [queryResult] = await conn.query<RowDataPacket[]>(query, [categoryId]);

        if (queryResult.length === 0) {
            return false;
        } else {
            return true;
        }

    } finally {
        conn.release();
    }
}

const checkCityIdExists = async ( inputCityId: any )=> {

    Logger.info("checking city Id exists");
    const conn = await getPool().getConnection();

    try {

        const query = "select id from city where id = ?";
        const [queryResult] = await conn.query<RowDataPacket[]>(query, [inputCityId]);

        if (queryResult.length === 0) {
            return false;
        } else {
            return true;
        }

    } finally {
        conn.release();
    }


}

const checkCommentIdExists = async ( inputCommentId: any )=> {
    Logger.info("checking comment Id exists");
    const conn = await getPool().getConnection();

    try {

        const query = "select * from blog_comments where id = ?";
        const [queryResult] = await conn.query<RowDataPacket[]>(query, [inputCommentId]);

        if (queryResult.length === 0) {
            return false;
        } else {
            return true;
        }

    } finally {
        conn.release();
    }

}


export {checkCommentIdExists, checkCityIdExists, checkCategoryIdInDb, blogSearch, updateBlogExecute, getSeriesOfBlog, updateBlogImage, getBlogImageExecute, getBlogExecute, addCommentToBlogExecute, commentParentIdIsNull, deleteBlogExecute, addBlogExecute, doesSeriesAlreadyExists, reactToBlogExecute, getCategories , getCities , getReactions, checkBlogIdExistsHelper, getBlogComments, getSpecificReaction, deleteReaction, getUserIdOfBlogCreator }

