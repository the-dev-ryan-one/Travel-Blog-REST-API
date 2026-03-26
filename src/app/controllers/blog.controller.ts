import {RequestHandler} from "express";
import Logger from "../../config/logger";
import * as blogModels from "../models/blog.model"
import {intValidator, validate} from "../services/validator";
import * as schemas from "../resources/schemas.json";
import {getUserIdFromToken, updateUserDetails} from "../models/user.model";
import {
    checkCityIdExists,
    checkCategoryIdInDb,
    getSeriesOfBlog,
    checkBlogIdExistsHelper,
    getBlogComments,
    getUserIdOfBlogCreator,
    updateBlogExecute
} from "../models/blog.model";


export const getBlog: RequestHandler = async (req, res) => {

    const blogToGet = parseInt(req.params.id as string , 10);

    if (isNaN(blogToGet) ) {
        res.status(400).send();
        return;
    }

    try {

        const validateBlogId = await checkBlogIdExistsHelper(blogToGet);
        if (validateBlogId !== true) {
            res.status(404).send();
            return;
        }


        if (req.query.cityIds) {
            const cityIdsList = Array.isArray(req.query.cityIds)?req.query.cityIds : [req.query.cityIds];
            let cityId;
            for (cityId of cityIdsList) {
                const validateCityId = await checkCityIdExists (cityId);
                if (validateCityId !== true) {
                    res.status(400).send();
                    return;
                }
            }
        }

        const retrievedBlog = await blogModels.getBlogExecute(blogToGet);
        res.status(200).json(retrievedBlog);

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

export const addBlog: RequestHandler = async (req, res) => {

    try {

        const userId = await getUserIdFromToken(req.headers['x-authorization'] as string);
        if (userId === null) {
            res.status(401).send();
            return;
        }

        const validated = await validate(schemas.blog_post, req.body);
        if (validated !== true) {
            res.status(400).send();
            return;
        }



        const validateCityId = await checkCityIdExists(req.body.cityId as number);
        if (!validateCityId) {
            res.status(400).send();
            return;
        }



        const seriesString = req.body['series'];

        if (await blogModels.doesSeriesAlreadyExists(seriesString, userId) ) {
            res.status(403).send();
            return;
        }

        let catId;
        for (catId of req.body['categoryIds']) {
            if (!await checkCategoryIdInDb(catId)) {
                res.status(400).send();
                return;
            }
        }

        const blogId = await blogModels.addBlogExecute(req.body, String(userId));
        res.status(201).json({blogId});


    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

export const deleteBlog: RequestHandler = async (req, res) => {

    const inputBlogId = parseInt(req.params.id as string , 10);

    if (isNaN(inputBlogId) ) {
        res.status(400).send();
        return;
    }

    try {

        const userId = await getUserIdFromToken(req.headers['x-authorization'] as string);
        if (userId === null) {
            res.status(401).send();
            return;
        }

        if (! await checkBlogIdExistsHelper(inputBlogId)) {
            res.status(404).send();
            return;
        }

        const blogComments: any[] = await getBlogComments(inputBlogId);
        const numberOfBlogComments = blogComments.length;

        if (numberOfBlogComments > 0) {
            res.status(403).send();
            return;
        }

        const blogCreator = await getUserIdOfBlogCreator(inputBlogId);

        if (blogCreator !== userId) {
            res.status(403).send();
            return;
        }

        
        await blogModels.deleteBlogExecute(inputBlogId);
        res.status(200).send();

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

export const getCategories: RequestHandler = async(req, res): Promise<void> => {
    try {

        const result = await blogModels.getCategories();
        res.status(200).json(result);

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

export const getCities: RequestHandler = async(req, res): Promise<void> => {
    try {

        const result = await blogModels.getCities();
        res.status(200).json(result);

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }

}

export const getSeries: RequestHandler = async (req, res): Promise<void> => {
    try {
        res.statusMessage = "Not Implemented!";
        res.status(501).send();
        return;
    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

export const updateBlog: RequestHandler = async (req, res): Promise<void> => {

    const inputBlogId = parseInt(req.params.id as string , 10);

    if (isNaN(inputBlogId) ) {
        res.status(400).send();
        return;
    }

    const validated = await validate(schemas.blog_patch, req.body);
    if (validated !== true) {
        res.status(400).send();
        return;
    }

    try {

        const userId = await getUserIdFromToken(req.headers['x-authorization'] as string);
        if (userId === null) {
            res.status(401).send();
            return;
        }

        let catId;
        if (Array.isArray(req.body.categoryIds)) {
            for (catId of req.body.categoryIds) {
                const validateId = await checkCategoryIdInDb(catId);
                if (!validateId) {
                    res.status(400).send();
                    return;
                }
            }
        } else if (req.body.categoryIds) {
            const validateId = await checkCategoryIdInDb([req.body.categoryIds]);
            if (!validateId) {
                res.status(400).send();
                return;
            }
        }


        const checkBlogExists = await checkBlogIdExistsHelper(inputBlogId);
        if (checkBlogExists !== true) {
            res.status(404).send();
            return;
        }

        const creatorOfBlog =  await getUserIdOfBlogCreator(inputBlogId);
        if (userId !== creatorOfBlog) {
            res.status(403).send();
            return;
        }

        const seriesofBlog = await getSeriesOfBlog(inputBlogId);
        if (seriesofBlog !== null && req.body['series']) {
            res.status(403).send();
            return;
        }

        const dbColNamesMapping: {[key: string]: string} = {
            title: 'title',
            description: 'description',
            cityId: 'city_id',
            categoryIds: 'category_id',
            series: 'series'
        }

        const sqlClauses = [];
        const sqlValues = [];
        const categoryIdsList = req.body['categoryIds'];

        let key;
        for ( key of Object.keys(req.body) ) {
            if (key !== "categoryIds") {
                sqlClauses.push(`${dbColNamesMapping[key]} = ?`);
                sqlValues.push(req.body[key]);
            }
        }


        await updateBlogExecute(sqlClauses, sqlValues, inputBlogId, categoryIdsList);
        res.status(200).send();

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

export const getAllBlogs: RequestHandler = async (req, res) => {

    const validated = await validate(schemas.blog_search, req.query);
    if (validated !== true) {
        res.status(400).send();
        return;
    }

    try {

        let categoriesList;
        if (req.query.categoryIds) {
            if (Array.isArray(req.query.categoryIds)) {
                categoriesList = req.query.categoryIds;
            } else {
                categoriesList = [req.query.categoryIds];
            }
            let element;
            for (element of categoriesList) {
                const idExists = await checkCategoryIdInDb(element);
                if (!idExists) {
                    res.status(400).send();
                    return;
                }
            }
        }

        if (req.query.cityIds) {

            const cityIdArray = Array.isArray(req.query.cityIds) ? req.query.cityIds : [req.query.cityIds];

            let id;
            for (id of cityIdArray) {
                if (!await checkCityIdExists(id)) {
                    res.status(400).send();
                    return;
                }
            }
        }

        if (req.query.interactedByMe === "true") {
            const userId = await getUserIdFromToken(req.headers['x-authorization'] as string);
            if (userId === null) {
                res.status(401).send();
                return;
            } else {
                const retrivedBlogs = await blogModels.blogSearch(req.query , userId);
                res.status(200).json(retrivedBlogs);
            }

        } else {
            const retrivedBlogs = await blogModels.blogSearch(req.query , 0);
            res.status(200).json(retrivedBlogs);
        }
        
    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}


