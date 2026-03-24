import {RequestHandler} from "express";
import Logger from '../../config/logger';
import * as userModels from '../models/user.model';
import {validate, intValidator} from '../services/validator';
import * as schemas from '../resources/schemas.json';
import {getPool} from "../../config/db";
import {RowDataPacket} from "mysql2";
import * as passwordServices from "../services/passwords";

import crypto from 'crypto';
import logger from "../../config/logger";
import {getUserIdFromToken, getuserSeries, viewUserDetails, fetchHashedUserPassword, checkIfEmailAlreadyExists, updateUserDetails} from "../models/user.model";
import {compare, hash} from "../services/passwords";



const register: RequestHandler = async (req, res): Promise<void> => {

    const validated = await validate(schemas.user_register, req.body);
    if (validated !== true) {

        res.status(400).send("Bad request");
        return;

    }

    try {
        const sqlQuery = "SELECT id FROM user WHERE email = ?";
        const [sqlResponse] = await getPool().query<RowDataPacket[]>(sqlQuery, [req.body.email]);
        if (sqlResponse.length > 0) {
            res.status(403).send(" Forbidden. Email already in use");
            return;
        }

        const result = await userModels.registerUser( req.body.firstName, req.body.lastName, req.body.email, await hash(req.body.password) );
        res.status(201).json({ userId: result.insertId });
        return;
    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send("Internal Sever Error");
    }
}

const login: RequestHandler = async (req, res): Promise<void> => {



    Logger.http('Logging in User');

    // Validate request body against the conversation schema
    const validation = await validate(schemas.user_login , req.body);

    if (validation !== true) {
        res.status(400).send("Bad Request");
        return;
    }

    try {
        const result = await userModels.loginUser(req.body.email , req.body.password);

        if (result.length === 0) {
            res.status(401).send("Unauthorized. Incorrect email/password");
            return;
        }

        const [user] = result;
        console.log("%%%%%%%%%%%%%%%%%%%%%% ");
        console.log([user]);
        console.log(user.password);
        console.log( req.body.password);

        if (user.password !== await hash(req.body.password) ) {
            res.status(401).send("Unauthorized. Incorrect email/password");
            return;
        }

            const randToken = crypto.randomBytes(32).toString('hex');
            await userModels.updateAuthToken(req.body.email , randToken);

        res.status(200).json({userId: user.id , token: randToken});

    } catch(err) {
        Logger.error(err);
        res.status(500).send(`Internal Server Error`);
    }


}

const logout: RequestHandler = async (req, res): Promise<void> => {

    Logger.http('Logging out User');
    const token = req.headers['x-authorization'] as string;

    if (!token) {
        res.status(401).send("Unauthorized. No authorization Cannot log out if you are not authenticated");
        return;
    }

    try {
        const result = await userModels.logoutUser(token);

        console.log("printing header : " , result);

        if (result == 0) {
            res.status(401).send("Unauthorized. No authorization Cannot log out if you are not authenticated" );
            return;
        }

        res.status(200).send("OK");

    } catch(err) {
        Logger.error(err);
        res.status(500).send(`Internal Server Error`);
    }


}

const view: RequestHandler = async (req, res): Promise<void> => {

    Logger.http("view user records");

    const id = req.params.id as string;
    const validation = parseInt(id, 10);

    if ( isNaN(validation) ) {
        res.status(400).send("Bad Request");
        return;
    }

    const conn = await getPool().getConnection();

    try {

        const userIdExistsQuery = "SELECT * from user WHERE id = ?";
        const [userIdExistsQueryResult] = await conn.query<RowDataPacket[]>(userIdExistsQuery , [req.params.id]);

        if (userIdExistsQueryResult.length === 0) {
            res.status(404).send("Not Found. No user with specified ID");
            return;
        }


        const authQuery = "SELECT auth_token FROM user WHERE id = ?";
        const [authQueryResult] = await conn.query<RowDataPacket[]>(authQuery , [req.params.id]);

        console.log("authQueryResult: " , authQueryResult);

        let isAuthenticated = false;

        if (authQueryResult[0].auth_token === ( req.headers['x-authorization'] as string ) ) {

            isAuthenticated = true;

        }

        const [dataQueryResult] = await viewUserDetails(req.params.id as string) ;

        console.log("dataQueryResult: " , dataQueryResult);

        if (isAuthenticated) {

            res.status(200).json({
                email: dataQueryResult.email,
                firstName: dataQueryResult.first_name,
                lastName: dataQueryResult.last_name
            });

        } else {

            res.status(200).json({
                firstName: dataQueryResult.first_name,
                lastName: dataQueryResult.last_name
            });

        }

    } catch(err) {

        logger.log(err);
        res.status(500).send("Internal Server Error");

    }

    finally {
        conn.release();
    }


}

const update: RequestHandler = async (req, res): Promise<void> => {

    const inputUserId = req.params.id as string;
    if ( await validate( schemas.user_edit , req.body ) !== true)  {
        res.status(400).send("Bad Request");
        return;
    }

    try {

        if ((await viewUserDetails(inputUserId)).length === 0) {
            res.status(404).send("Not Found");
            return;
        }

        const token = req.headers['x-authorization'] as string;
        const authorisationCheck = await getUserIdFromToken(token);

        if (authorisationCheck === null) {
            res.status(401).send("Unauthorized");
            return;
        }

        if (String(authorisationCheck) != inputUserId) {
            res.status(403).send("Can not edit another user's information");
            return;
        }

        if (req.body['password']) {


            if (req.body['password'] === req.body['currentPassword']) {
                res.status(403).send("Identical current and new passwords");
                return;
            }

            const passwordHashFromDb = await fetchHashedUserPassword(inputUserId);
            const inputPassword = req.body['currentPassword'];

            if (!(await compare(inputPassword, passwordHashFromDb))) {
                res.status(401).send("Unauthorized");
                return;
            }

        }

        if (req.body['email']) {

            const inputEmail = req.body['email'] as string;
            if (await checkIfEmailAlreadyExists(inputEmail)) {
                res.status(403).send("Email is already in use");
                return;
            }

        }

        const dbColNamesMapping: {[key: string]: string} = {
            firstName: 'first_name',
            lastName: 'last_name',
            email: 'email',
            password: 'password'
        }

        const sqlClauses = [];
        const sqlValues = [];

        let key;
        for ( key of Object.keys(req.body) ) {
            if (key !== "currentPassword" ) {
                sqlClauses.push(`${dbColNamesMapping[key]} = ?`);
                if (key === "password") {
                    sqlValues.push(await hash(req.body[key]) );
                } else {
                    sqlValues.push(req.body[key]);
                }
            }
        }

        await updateUserDetails(sqlClauses, sqlValues, inputUserId);
        res.status(200).send("OK");
        
    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

const getSeries: RequestHandler = async (req, res) => {

    Logger.http("Get user series");

    const id = req.params.id as string;
    const parsedInt = parseInt(id, 10);

    if (isNaN(parsedInt)) {
        res.status(400).send("Bad Request");
        return;
    }

    const conn = await getPool().getConnection();

    try {

        const userIdExistsQuery = "SELECT id FROM user WHERE id = ?";
        const [userIdExistsQueryResult] = await conn.query<RowDataPacket[]>(userIdExistsQuery, [req.params.id]);

        if (userIdExistsQueryResult.length === 0) {
            res.status(404).send("Not Found. No user with specified ID");
            return;
        }

        const retrievedSeries = await getuserSeries(id);
        res.status(200).json(retrievedSeries);

    } catch (error) {
        Logger.error(error);
        res.status(500).send("Internal Server Error");

    } finally {

        conn.release();

    }

}

export { register, login, logout, view, update, getSeries }