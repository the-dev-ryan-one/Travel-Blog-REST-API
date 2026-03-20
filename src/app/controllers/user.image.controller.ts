import {RequestHandler} from "express";
import Logger from "../../config/logger";
import {intValidator} from "../services/validator";
import {deleteUserImageExecute, viewUserDetails, getUserImageExecute, getUserIdFromToken} from "../models/user.model";
import fs from "mz/fs";


const getImage: RequestHandler = async (req, res): Promise<void> => {

    const inputUserId = req.params.id as string;

    if (!intValidator(inputUserId) ) {
        res.status(400).send("Bad Request");
        return;
    }

    try {

        const checkUserInDb = await viewUserDetails(inputUserId);
        if (checkUserInDb.length === 0) {
            res.status(404).send("Not Found. No user with specified ID");
            return;
        }

        const retrievedImage = await getUserImageExecute(inputUserId);
        if (retrievedImage === null) {
            res.status(404).send("Not Found. User has no image");
            return;
        } else {
            const pathToImage =  `./storage/images/${retrievedImage}`;
            res.status(200).sendFile(pathToImage, { root: '.' });
            return;
        }

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

const setImage: RequestHandler = async (req, res): Promise<void> => {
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

const deleteImage: RequestHandler = async (req, res): Promise<void> => {

    const inputUserId = req.params.id as string;
    if (!intValidator(inputUserId) ) {
        res.status(400).send("Bad Request");
        return;
    }

    try {

        const token = req.headers['x-authorization'] as string;
        const userIdRetrievedByToken = await getUserIdFromToken(token);
        if (userIdRetrievedByToken === null) {
            res.status(401).send("Unauthorized");
            return;
        }

        const checkUserInDb = await viewUserDetails(inputUserId);
        if (checkUserInDb.length === 0) {
            res.status(404).send("Not Found. No user with specified ID");
            return;
        }

        const retrievedImage = await getUserImageExecute(inputUserId);
        if (retrievedImage === null) {
            res.status(404).send("Not Found. User has no image");
            return;
        }
        
        if (userIdRetrievedByToken !== parseInt(inputUserId) ) {
            res.status(403).send("Forbidden. Can not delete another user's profile photo");
            return;
        }


        await fs.unlink(`./storage/images/${retrievedImage}`);
        await deleteUserImageExecute(inputUserId);
        res.status(200).send("OK");

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

export {getImage, setImage, deleteImage}
