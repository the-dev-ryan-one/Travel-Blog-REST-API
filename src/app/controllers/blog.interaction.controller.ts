import Logger from "../../config/logger";
import {RequestHandler} from "express";
import {addCommentToBlogExecute, commentParentIdIsNull, reactToBlogExecute, getUserIdOfBlogCreator, getCategories , getCities , getReactions, checkBlogIdExistsHelper, getBlogComments , getSpecificReaction, deleteReaction} from "../models/blog.model";
import {getPool} from "../../config/db";
import {RowDataPacket} from "mysql2";
import {intValidator, validate} from "../services/validator";
import {getUserIdFromToken} from "../models/user.model";
import * as schemas from "../resources/schemas.json";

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
    const reaction = req.body['reaction'];
    const validReactions = ['REACTION_1', 'REACTION_2', 'REACTION_3', 'REACTION_4', 'REACTION_5'];

    Logger.http("Reacting to blog");

    if (!intValidator(inputBlogId) ) {
        res.status(400).send("Bad Request");
        return;
    }

    if (!validReactions.includes(reaction)) {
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

        const blogCreatorId = await getUserIdOfBlogCreator(inputBlogId);

        if (blogCreatorId === userId) {
            res.status(403).send("Forbidden. Can not react to a blog you created.");
            return;
        }

        const reactionAlreadyExists = await getSpecificReaction(inputBlogId, String(userId) );

        if (reactionAlreadyExists !== null) {
            await reactToBlogExecute(inputBlogId , userId, reaction , true);
            res.status(200).send("OK")
        } else {
            await reactToBlogExecute(inputBlogId , userId, reaction, false);
            res.status(200).send("OK")
        }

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

    const inputBlogId = req.params['id'] as string;

    const validated = await validate(schemas.blog_comment_post, req.body);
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

        // const blogId = req.params;
        const IdExists = await checkBlogIdExistsHelper( inputBlogId);
        if (IdExists !== true) {
            res.status(404).send("Not Found. No blog with specified ID");
            return;
        }

        if (req.body['parentId'] !== null) {
            if (!await commentParentIdIsNull(req.body['parentId'])) {
                res.status(403).send("Forbidden. Cannot add comment to a comment that already has a parent");
                return;
            }
        }

        await addCommentToBlogExecute(inputBlogId, req.body['comment'], req.body['parentId'], String(userId) );
        res.status(201).send("Created");

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}
