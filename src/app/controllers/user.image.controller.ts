import {RequestHandler} from "express";
import Logger from "../../config/logger";
import {intValidator} from "../services/validator";
import {updateUserImage, deleteUserImageExecute, viewUserDetails, getUserImageExecute, getUserIdFromToken} from "../models/user.model";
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

const setImage: RequestHandler = async (req, res): Promise<void> => {

    const inputUserId = req.params.id as string;
    const imageTypeProvided = req.headers['content-type'] as string;
    
    if (!intValidator(inputUserId) ) {
        res.status(400).send("Bad Request. input user ID param not valid");
        return;
    }

    const acceptableImageFileFormatsList = ['image/png','image/jpeg','image/gif'];
    if (!acceptableImageFileFormatsList.includes(imageTypeProvided)) {
        res.status(400).send("Bad Request. Invalid image supplied (possibly incorrect file type)");
        return;
    }

    try {
        
        const checkUserInDb = await viewUserDetails(inputUserId);
        if (checkUserInDb.length === 0) {
            res.status(404).send("Not Found. No user with specified ID");
            return;
        }

        const token = req.headers['x-authorization'] as string;
        const userIdRetrievedByToken = await getUserIdFromToken(token);
        if (userIdRetrievedByToken === null) {
            res.status(401).send("Unauthorized");
            return;
        }

        if (userIdRetrievedByToken !== parseInt(inputUserId) ) {
            res.status(403).send("Forbidden. Can not change another user's profile photo");
            return;
        }

        const retrievedImage = await getUserImageExecute(inputUserId);
        const newImageFileName='user_'+String(inputUserId)+'.'+imageTypeProvided.replace('image/', '');
        await fs.writeFile(`./storage/images/${newImageFileName}`, req.body);

        if (retrievedImage === null) {
            await updateUserImage(inputUserId , newImageFileName);
            res.status(201).send("Created (New image created)");
            return;
        } else {
            await fs.unlink(`./storage/images/${retrievedImage}`);
            await updateUserImage(inputUserId, newImageFileName);
            res.status(200).send("OK (Image updated).");
            return;
        }

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

export {getImage, setImage, deleteImage}
