import sqlite3, re
from pathlib import Path
source=Path('src/cn/sanrenxing/trip/MainActivity.java').read_text()
db=sqlite3.connect(':memory:')
def sql(start):
    return re.search('"('+start+'[^"]*)"',source)[1]
db.execute(sql('CREATE TABLE'))
db.executescript("""
CREATE TABLE trips(id INTEGER PRIMARY KEY,name TEXT,party INTEGER,start TEXT);
CREATE TABLE bills(id INTEGER PRIMARY KEY,trip INTEGER,day TEXT,category INTEGER,amount INTEGER,people INTEGER,mode INTEGER,note TEXT);
INSERT INTO trips VALUES (1,'杭州',3,'2026-12-30'),(2,'厦门',2,'2026-01-01');
INSERT INTO bills VALUES(1,1,'2026-12-27',2,10000,2,1,'住宿');
""")
assert [x[1] for x in db.execute(sql('SELECT id,name'))]==['厦门','杭州']
assert list(db.execute(sql('SELECT day'),(1,)))==[('2026-12-27',2,10000,2,1,'住宿')]
assert not list(db.execute(sql('SELECT day'),(2,)))
data='🏨旅行'*100000
with db:
    for i in range(0,len(data),65536):
        db.execute('INSERT INTO snapshots VALUES (?,?)',(i,data[i:i+65536]))
db.execute('DELETE FROM snapshots')
db.rollback()
assert ''.join(x[0] for x in db.execute(sql('SELECT data')))==data
print('Verified legacy queries, rollback and snapshot ordering')
