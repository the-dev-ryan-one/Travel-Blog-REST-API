import Logger from "../../config/logger";
import {RequestHandler} from "express";
import {checkCommentIdExists, addCommentToBlogExecute, commentParentIdIsNull, reactToBlogExecute, getUserIdOfBlogCreator, getCategories , getCities , getReactions, checkBlogIdExistsHelper, getBlogComments , getSpecificReaction, deleteReaction} from "../models/blog.model";
import {getPool} from "../../config/db";
import {RowDataPacket} from "mysql2";
import {intValidator, validate} from "../services/validator";
import {getUserIdFromToken} from "../models/user.model";
import * as schemas from "../resources/schemas.json";

export const getAllBlogReactions: RequestHandler = async (req, res) => {

    Logger.http("Get all the reactions for a blog");

    const id = parseInt(req.params.id as string , 10);

    if (isNaN(id) ) {
        res.status(400).send();
        return;
    }

    try {

        const IdExists = await checkBlogIdExistsHelper(id);

        if (IdExists != true) {
            res.status(404).send();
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

    const authToken = req.headers['x-authorization'] as string
    const reaction = req.body['reaction'];
    const validReactions = ['REACTION_1', 'REACTION_2', 'REACTION_3', 'REACTION_4', 'REACTION_5'];

    Logger.http("Reacting to blog");


    const inputBlogId = parseInt(req.params.id as string , 10);

    if (isNaN(inputBlogId) ) {
        res.status(400).send();
        return;
    }

    if (!validReactions.includes(reaction)) {
        res.status(400).send();
        return;
    }

    try {

        const userId = await getUserIdFromToken(authToken);
        if (userId === null) {
            res.status(401).send();
            return;
        }

        if (!await checkBlogIdExistsHelper(inputBlogId)) {
            res.status(404).send();
            return;
        }

        const blogCreatorId = await getUserIdOfBlogCreator(inputBlogId);

        if (blogCreatorId === userId) {
            res.status(403).send();
            return;
        }

        const reactionAlreadyExists = await getSpecificReaction(inputBlogId, String(userId) );

        if (reactionAlreadyExists !== null) {
            await reactToBlogExecute(inputBlogId , userId, reaction , true);
            res.status(200).send();
        } else {
            await reactToBlogExecute(inputBlogId , userId, reaction, false);
            res.status(200).send();
        }

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

const deleteReactionFromBlog: RequestHandler = async (req, res) => {

    Logger.http("Deleting Blog Reaction");

    // if (!intValidator(req.params.id as string) ) {
    //     res.status(400).send();
    //     return;
    // }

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

        if (!(await checkBlogIdExistsHelper(inputBlogId)) ) {
            res.status(404).send();
            return;
        }
        
        if (await getSpecificReaction(inputBlogId, String(userId) ) === null) {
            res.status(403).send();
            return;
        }

        await deleteReaction(inputBlogId, userId);
        res.status(200).send();

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}
export default deleteReactionFromBlog

export const getAllBlogComments: RequestHandler = async (req, res) => {


    const blogId = parseInt(req.params.id as string, 10);

    if (isNaN(blogId) ) {
        res.status(400).send();
        return;
    }

    try {

        const validateBlogId = await checkBlogIdExistsHelper(blogId);

        if (validateBlogId != true) {
            res.status(404).send();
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

    const inputBlogId = parseInt(req.params['id'] as string , 10);

    if (isNaN(inputBlogId) ) {
        res.status(400).send();
        return;
    }

    const validated = await validate(schemas.blog_comment_post, req.body);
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

        const IdExists = await checkBlogIdExistsHelper( inputBlogId);
        if (IdExists !== true) {
            res.status(404).send();
            return;
        }

        if (req.body['parentId'] != null) {

            const commentExists = await checkCommentIdExists(req.body['parentId']);
            if (!commentExists) {
                res.status(404).send();
                return;
            }

            if (!await commentParentIdIsNull(req.body['parentId'])) {
                res.status(403).send();
                return;
            }
        }

        await addCommentToBlogExecute(inputBlogId, req.body['comment'], req.body['parentId'], String(userId) );
        res.status(201).send();

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}
