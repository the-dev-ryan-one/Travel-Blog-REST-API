import Logger from "../../config/logger";
import {RequestHandler} from "express";
import {getCategories , getCities , getReactions, checkBlogIdExistsHelper, getBlogComments , getSpecificReaction, deleteReaction} from "../models/blog.model";
import {getPool} from "../../config/db";
import {RowDataPacket} from "mysql2";
import {intValidator} from "../services/validator";
import {getUserIdFromToken} from "../models/user.model";

export const getAllBlogReactions: RequestHandler = async (req, res) => {

    Logger.http("Get all the reactions for a blog");

    const id = req.params.id as string;
    const validation = parseInt(id, 10);

    if (isNaN(validation)) {
        res.status(400).send("Bad Request");
        return;
    }

    try {

        const IdExists = await checkBlogIdExistsHelper(id);

        if (IdExists != true) {
            res.status(404).send("Not Found. No blog with specified ID");
            return;
        }

        const reactionsList = await getReactions(id);

        res.status(200).json(reactionsList);

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();

    }

}

export const reactToBlog: RequestHandler = async (req, res) => {

    const inputBlogId = req.params.id as string
    const authToken = req.headers['x-authorization'] as string

    Logger.http("Reacting to blog");

    if (!intValidator(inputBlogId) ) {
        res.status(400).send("Bad Request");
        return;
    }

    try {

        const userId = await getUserIdFromToken(authToken);
        if (userId === null) {
            res.status(401).send("Unauthorized");
            return;
        }

        if (!await checkBlogIdExistsHelper(inputBlogId)) {
            res.status(404).send("Not found. No blog with id");
            return;
        }
        
        const reactionAlreadyExists = await getSpecificReaction(inputBlogId, userId);

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

export const deleteReactionFromBlog: RequestHandler = async (req, res) => {

    Logger.http("Deleting Blog Reaction");

    if (!intValidator(req.params.id as string) ) {
        res.status(400).send("Bad Request");
        return;
    }

    try {

        const userId = await getUserIdFromToken(req.headers['x-authorization'] as string);

        if (userId === null) {
            res.status(401).send("Unauthorized");
            return;
        }

        if (!(await checkBlogIdExistsHelper(req.params.id as string)) ) {
            res.status(404).send("Not found .No blog with id");
            return;
        }
        
        if (await getSpecificReaction(req.params.id as string, String(userId) ) === null) {
            res.status(403).send("Forbidden. Can not remove a reaction when one doesn't exist.");
            return;
        }

        await deleteReaction(req.params.id as string, userId);
        res.status(200).send("OK");

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

export const getAllBlogComments: RequestHandler = async (req, res) => {

    const blogId = req.params.id as string;
    const validation = parseInt(blogId, 10);

    if (isNaN(validation)) {
        res.status(400).send("Bad Request");
        return;
    }

    try {

        const validateBlogId = await checkBlogIdExistsHelper(blogId);

        if (validateBlogId != true) {
            res.status(404).send("Not Found. No blog found with id");
            return;
        }

        const commentsList = await getBlogComments(blogId);
        res.status(200).json(commentsList);


    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();

    }

}

export const addCommentToBlog: RequestHandler = async (req, res) => {

    try {




    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}
