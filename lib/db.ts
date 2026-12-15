import sql from "mssql";

// One shared connection pool per server process (also survives hot reload in dev).
const g = globalThis as unknown as { __mssqlPool?: Promise<sql.ConnectionPool> };

export function getPool(): Promise<sql.ConnectionPool> {
  if (!g.__mssqlPool) {
    const cs = process.env.MSSQL_CONNECTION;
    if (!cs) throw new Error("MSSQL_CONNECTION is not set");
    g.__mssqlPool = new sql.ConnectionPool(cs).connect().catch((e) => {
      g.__mssqlPool = undefined; // retry on the next request
      throw e;
    });
  }
  return g.__mssqlPool;
}

export const ORDER_PREFIX = process.env.ORDER_ID_PREFIX || "RRRCRM";

export type NewOrder = {
  name: string;
  mobile: string;
  address: string;
  pincode: string;
  city: string | null;
  tehsil: string | null;
  district: string | null;
  state: string | null;
  source: string;
  productName: string;
  quantity: number;
  price: number;
  remark: string;
};

/*
  Generates the next Order ID and inserts the order in one transaction.

  - sp_getapplock makes concurrent orders wait their turn, so two customers
    ordering at the same moment can never get the same ID.
  - The next number is MAX(existing number) + 1 over every RRRCRM... ID,
    whatever its padding (RRRCRM0919 counts as 919), so numbers never repeat.
  - The WHILE loop is the "agar ye ID pehle se hai to ek badha do" check.
*/
export const INSERT_SQL = `
SET XACT_ABORT ON;
BEGIN TRAN;

DECLARE @lock int;
EXEC @lock = sp_getapplock @Resource = 'TblOrders_OrderId_Sequence', @LockMode = 'Exclusive',
                           @LockOwner = 'Transaction', @LockTimeout = 15000;
IF @lock < 0 THROW 50001, 'Order ID sequence is busy, try again', 1;

DECLARE @plen int = LEN(@prefix);
DECLARE @n int = 1 + ISNULL((
  SELECT MAX(TRY_CAST(SUBSTRING(OrderId, @plen + 1, 20) AS int))
  FROM dbo.TblOrders WHERE OrderId LIKE @prefix + '%'), 0);

WHILE EXISTS (SELECT 1 FROM dbo.TblOrders
              WHERE OrderId LIKE @prefix + '%' AND TRY_CAST(SUBSTRING(OrderId, @plen + 1, 20) AS int) = @n)
  SET @n = @n + 1;

DECLARE @orderId varchar(100) = @prefix + FORMAT(@n, 'D5');

INSERT INTO dbo.TblOrders
  (OrderId, [DateTime], Name, Number, Address, City, Pincode, Status, WebsiteSource,
   PaymentStatus, Remark, ProductName, Quantity, Price, Tehsil, DistrictName, StateName, ChannelName)
OUTPUT INSERTED.Id, INSERTED.OrderId
VALUES
  (@orderId, DATEADD(MINUTE, 330, GETUTCDATE()), @name, @mobile, @address, @city, @pincode,
   'Confirm Order', @source, 'Pending', @remark, @productName, @quantity, @price,
   @tehsil, @district, @state, @source);

COMMIT;
`;

/** Binds every parameter INSERT_SQL needs. */
export function bindOrder(req: sql.Request, o: NewOrder, prefix = ORDER_PREFIX): sql.Request {
  return req
    .input("prefix", sql.VarChar(20), prefix)
    .input("name", sql.NVarChar(sql.MAX), o.name)
    .input("mobile", sql.VarChar(50), o.mobile)
    .input("address", sql.NVarChar(sql.MAX), o.address)
    .input("city", sql.NVarChar(sql.MAX), o.city)
    .input("pincode", sql.NVarChar(sql.MAX), o.pincode)
    .input("source", sql.VarChar(50), o.source.slice(0, 50))
    .input("remark", sql.VarChar(sql.MAX), o.remark)
    .input("productName", sql.VarChar(100), o.productName.slice(0, 100))
    .input("quantity", sql.Int, o.quantity)
    .input("price", sql.Float, o.price)
    .input("tehsil", sql.NVarChar(150), o.tehsil)
    .input("district", sql.NVarChar(150), o.district)
    .input("state", sql.NVarChar(150), o.state);
}

export async function insertOrder(
  o: NewOrder,
  tx?: sql.Transaction
): Promise<{ id: number; orderId: string }> {
  const req = tx ? new sql.Request(tx) : (await getPool()).request();
  const r = await bindOrder(req, o).query<{ Id: number; OrderId: string }>(INSERT_SQL);
  const row = r.recordset[0];
  return { id: row.Id, orderId: row.OrderId };
}
