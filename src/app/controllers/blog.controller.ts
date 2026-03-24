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

    const blogToGet = req.params.id as string;
    const validation = parseInt(blogToGet);

    if (isNaN(validation)) {
        res.status(400).send("Bad Request");
        return;
    }

    try {

        const validateBlogId = await checkBlogIdExistsHelper(blogToGet);
        if (validateBlogId !== true) {
            res.status(404).send("Not Found. No blog found with id");
            return;
        }


        if (req.query.cityIds) {
            const cityIdsList = Array.isArray(req.query.cityIds)?req.query.cityIds : [req.query.cityIds];
            let cityId;
            for (cityId of cityIdsList) {
                const validateCityId = await checkCityIdExists (cityId);
                if (validateCityId !== true) {
                    res.status(400).send("Not Found. 1 or more cities not found");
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

    const validated = await validate(schemas.blog_post, req.body);
    if (validated !== true) {
        res.status(400).send("Bad request");
        return;
    }

    try {

        const validateCityId = await checkCityIdExists(req.body.cityId as number);
        if (!validateCityId) {
            res.status(400).send("Bad request");
            return;
        }

        const userId = await getUserIdFromToken(req.headers['x-authorization'] as string);

        if (userId === null) {
            res.status(401).send("Unauthorized");
            return;
        }

        const seriesString = req.body['series'];

        if (await blogModels.doesSeriesAlreadyExists(seriesString, String(userId)) ) {
            res.status(403).send("Forbidden. Another user has already used this series");
            return;
        }

        const blogId = await blogModels.addBlogExecute(req.body, String(userId) );
        res.status(201).json({blogId});

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

export const deleteBlog: RequestHandler = async (req, res) => {

    const inputBlogId = req.params.id as string;

    if (!intValidator(inputBlogId) ) {
        res.status(400).send("Bad Request");
        return;
    }

    try {

        const userId = await getUserIdFromToken(req.headers['x-authorization'] as string);
        if (userId === null) {
            res.status(401).send("Unauthorized");
            return;
        }

        if (! await checkBlogIdExistsHelper(inputBlogId)) {
            res.status(404).send("Not Found. No blog found with id");
            return;
        }

        const blogComments: any[] = await getBlogComments(inputBlogId);
        const numberOfBlogComments = blogComments.length;

        if (numberOfBlogComments > 0) {
            res.status(403).send("Forbidden. Can not delete a blog with one or more comments");
            return;
        }

        const blogCreator = await getUserIdOfBlogCreator(inputBlogId);

        if (blogCreator !== userId) {
            res.status(403).send("Forbidden. Only the creator of a blog may delete it");
            return;
        }

        
        await blogModels.deleteBlogExecute(inputBlogId);
        res.status(200).send("OK");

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

    const inputBlogId = req.params.id as string;

    if (!intValidator(inputBlogId) ) {
        res.status(400).send("Bad Request. invalid param input");
        return;
    }

    const validated = await validate(schemas.blog_patch, req.body);
    if (validated !== true) {
        res.status(400).send("Bad request. invalid request body");
        return;
    }

    try {

        const userId = await getUserIdFromToken(req.headers['x-authorization'] as string);
        if (userId === null) {
            res.status(401).send("Unauthorized");
            return;
        }

        let catId;
        if (Array.isArray(req.body.categoryIds)) {
            for (catId of req.body.categoryIds) {
                const validateId = await checkCategoryIdInDb(catId);
                if (!validateId) {
                    res.status(400).send("Bad request. invalid catrgory id");
                    return;
                }
            }
        } else if (req.body.categoryIds) {
            const validateId = await checkCategoryIdInDb([req.body.categoryIds]);
            if (!validateId) {
                res.status(400).send("Bad request. invalid catrgory id");
                return;
            }
        }


        const checkBlogExists = await checkBlogIdExistsHelper(inputBlogId);
        if (checkBlogExists !== true) {
            res.status(404).send("Not Found. No blog found with id");
            return;
        }

        const creatorOfBlog =  await getUserIdOfBlogCreator(inputBlogId);
        if (userId !== creatorOfBlog) {
            res.status(403).send("Forbidden. Only the creator of a blog may change it");
            return;
        }

        const seriesofBlog = await getSeriesOfBlog(inputBlogId);
        if (seriesofBlog !== null && req.body['series']) {
            res.status(403).send("Forbidden. May not change the series of a blog once it is set");
            return;
        }

        const dbColNamesMapping: {[key: string]: string} = {
            title: 'title',
            description: 'description',
            cityId: 'city_id',
            categoryIds: 'category_id'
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
        res.status(200).send("OK");

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

export const getAllBlogs: RequestHandler = async (req, res) => {

    const validated = await validate(schemas.blog_search, req.query);
    if (validated !== true) {
        res.status(400).send("Bad request");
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
                    res.status(400).send("Bad request");
                    return;
                }
            }
        }

        if (req.query.interactedByMe === "true") {
            const userId = await getUserIdFromToken(req.headers['x-authorization'] as string);
            if (userId === null) {
                res.status(401).send("Unauthorized");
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


