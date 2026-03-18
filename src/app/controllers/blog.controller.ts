import {RequestHandler} from "express";
import Logger from "../../config/logger";
import * as blogModels from "../models/blog.model"
import {validate} from "../services/validator";
import * as schemas from "../resources/schemas.json";
import {getUserIdFromToken} from "../models/user.model";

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
