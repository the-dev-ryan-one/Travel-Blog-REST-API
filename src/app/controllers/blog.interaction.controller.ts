import Logger from "../../config/logger";
import {RequestHandler} from "express";
import {checkBlogIdExistsHelper, getReactions} from "../models/blog.model";
import {getPool} from "../../config/db";
import {RowDataPacket} from "mysql2";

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

export const deleteReactionFromBlog: RequestHandler = async (req, res) => {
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

export const getAllBlogComments: RequestHandler = async (req, res) => {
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

export const addCommentToBlog: RequestHandler = async (req, res) => {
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
