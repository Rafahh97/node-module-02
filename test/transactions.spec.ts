import { app } from '../src/app.js'
import { execSync } from 'node:child_process';
import { describe, it, beforeAll, afterAll, expect, beforeEach } from 'vitest';
import request from 'supertest';

describe('Transactions routes', () => {
  beforeAll(async () => {
    await app.ready()
  });

  afterAll(async () => {
    await app.close()
  });

  beforeEach(async () => {
    execSync('npm run knex migrate:rollback --all');
    execSync('npm run knex migrate:latest');
  });

  it('should be able to create a new transaction', async () => {
    await request(app.server)
      .post('/transactions')
      .send({
        title: 'Test Transaction',
        amount: 100,
        type: 'credit'
      })
      .expect(201)
  });

  it('should be able to list all transactions', async () => {
    const createTransactionResponse = await request(app.server)
      .post('/transactions')
      .send({
        title: 'Test Transaction',
        amount: 200,
        type: 'credit'
      });

    const cookies = createTransactionResponse.get('Set-Cookie');

    if (!cookies) {
      throw new Error('Set-Cookie header was not returned');
    }
    
    const listTransactionsResponse = await request(app.server)
      .get('/transactions')
      .set('Cookie', cookies)
      .expect(200);

    expect(listTransactionsResponse.body.transactions).toEqual([
      expect.objectContaining({
        title: 'Test Transaction',
        amount: 200,
      })
    ]);
  });

  it('should be able to get a specific transaction', async () => {
    const createTransactionResponse = await request(app.server)
      .post('/transactions')
      .send({
        title: 'Test Transaction',
        amount: 300,
        type: 'credit'
      }); 

    const cookies = createTransactionResponse.get('Set-Cookie');

    if (!cookies) {
      throw new Error('Set-Cookie header was not returned');
    }

    const listTransactionsResponse = await request(app.server)
      .get('/transactions')
      .set('Cookie', cookies)
      .expect(200);

    const transactionId = listTransactionsResponse.body.transactions[0].id;

    const getTransactionResponse = await request(app.server)
      .get(`/transactions/${transactionId}`)
      .set('Cookie', cookies)
      .expect(200);

    expect(getTransactionResponse.body.transaction).toEqual(
      expect.objectContaining({
        title: 'Test Transaction',
        amount: 300,
      })
    );
  });

  it('should be able to get the summary', async () => {
    const createTransactionResponse = await request(app.server)
      .post('/transactions')
      .send({
        title: 'Credit Transaction',
        amount: 200,
        type: 'credit'
      });

    const cookies = createTransactionResponse.get('Set-Cookie');

    if (!cookies) {
      throw new Error('Set-Cookie header was not returned');
    }

    await request(app.server)
      .post('/transactions')
      .set('Cookie', cookies)
      .send({
        title: 'Debit Transaction',
        amount: 50,
        type: 'debit'
      });
    
    const summaryResponse = await request(app.server)
      .get('/transactions/summary')
      .set('Cookie', cookies)
      .expect(200);

    expect(summaryResponse.body.summary).toEqual({
      amount: 150
    });
  });
});