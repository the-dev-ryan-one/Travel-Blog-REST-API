import Logger from "../../config/logger";
import {RequestHandler} from "express";
import {intValidator} from "../services/validator";
import {getUserIdFromToken, getUserImageExecute, updateUserImage, viewUserDetails} from "../models/user.model";
import {
    checkBlogIdExistsHelper,
    getBlogImageExecute,
    getUserIdOfBlogCreator,
    updateBlogImage
} from "../models/blog.model";
import fs from "mz/fs";

export const getBlogImage: RequestHandler = async (req, res): Promise<void> => {

    const inputBlogId = parseInt(req.params.id as string , 10);

    if (isNaN(inputBlogId) ) {
        res.status(400).send();
        return;
    }

    try {

        const checkBlogInDb = await checkBlogIdExistsHelper(inputBlogId);
        if (!checkBlogInDb) {
            res.status(404).send();
            return;
        }

        const retrievedImage = await getBlogImageExecute(inputBlogId);
        if (retrievedImage === null) {
            res.status(404).send();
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

export const setBlogImage: RequestHandler = async (req, res): Promise<void> => {

    const imageTypeProvided = req.headers['content-type'] as string;

    const inputBlogId = parseInt(req.params.id as string , 10);

    if (isNaN(inputBlogId) ) {
        res.status(400).send();
        return;
    }

    const acceptableImageFileFormatsList = ['image/png','image/jpeg','image/gif'];
    if (!acceptableImageFileFormatsList.includes(imageTypeProvided)) {
        res.status(400).send();
        return;
    }

    try {

        const checkBlogInDb = await checkBlogIdExistsHelper(inputBlogId);
        if (!checkBlogInDb) {
            res.status(404).send();
            return;
        }

        const token = req.headers['x-authorization'] as string;
        const userIdRetrievedByToken = await getUserIdFromToken(token);
        if (userIdRetrievedByToken === null) {
            res.status(401).send();
            return;
        }

        const creatorOfBlog = await getUserIdOfBlogCreator(inputBlogId);
        if (creatorOfBlog != userIdRetrievedByToken) {
            res.status(403).send();
            return;
        }

        const retrievedImage = await getBlogImageExecute(inputBlogId);
        const newImageFileName='blog_'+String(inputBlogId)+'.'+imageTypeProvided.replace('image/', '');
        await fs.writeFile(`./storage/images/${newImageFileName}`, req.body);

        if (retrievedImage === null) {
            await updateBlogImage(inputBlogId , newImageFileName);
            res.status(201).send();
            return;
        } else {

            try {
                await fs.unlink(`./storage/images/${retrievedImage}`);
            } catch {

            }
            await updateBlogImage(inputBlogId, newImageFileName);
            res.status(200).send();
            return;
        }

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}
