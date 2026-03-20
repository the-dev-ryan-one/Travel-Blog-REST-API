import {RequestHandler} from "express";
import Logger from "../../config/logger";
import * as blogModels from "../models/blog.model"
import {intValidator, validate} from "../services/validator";
import * as schemas from "../resources/schemas.json";
import {getUserIdFromToken} from "../models/user.model";
import {checkBlogIdExistsHelper, getBlogComments, getUserIdOfBlogCreator} from "../models/blog.model";

export const getAllBlogs: RequestHandler = async (req, res) => {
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

export const updateBlog: RequestHandler = async (req, res) => {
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
