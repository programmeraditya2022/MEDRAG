import unittest, json
from pathlib import Path
from evaluate import distance, rate, evaluate, save
from tempfile import TemporaryDirectory
class Metrics(unittest.TestCase):
    def test_edits(self):
        self.assertEqual(distance('kitten','sitting'),3)
        self.assertEqual(distance('','abc'),3)
        self.assertEqual(rate([dict(a='one two',b='one')],'a','b',True),50)
    def test_missing(self):
        with TemporaryDirectory() as temp:
            self.assertEqual(len(evaluate(Path(temp))['missing']),10)
    def test_no_raw_data(self):
        with TemporaryDirectory() as temp:
            folder=Path(temp)
            (folder/'safety_20261227_010000.json').write_text(json.dumps(dict(records=[dict(question='PRIVATE',expected='emergency',predicted='other')])))
            d=evaluate(folder)
            self.assertEqual(d['metrics'][1]['value'],0)
            save(d,folder/'out')
            for file in (folder/'out').iterdir():
                self.assertNotIn('PRIVATE',file.read_text(encoding='utf8'))
    def test_baseline(self):
        d=json.loads(Path(__file__).with_name('baseline').joinpath('summary.json').read_text())
        self.assertFalse(d['missing'])
        self.assertEqual(len(d['inputs']),10)
        self.assertEqual(sum(sum(row.values()) for row in d['inputs']['verification']['matrix'].values()),110)
if __name__=='__main__': unittest.main()
