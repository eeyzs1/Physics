"""Check the numerical model, worked examples and the two independently edited editions."""

import html
import json
from math import cos, e, erf, exp, log, log10, pi, radians, sin, sqrt
from pathlib import Path
import re
import unittest

from tools.check_course import PageInfo
from tools.intro_content import INTRO_CHECKS


ROOT = Path(__file__).resolve().parents[1]


def read(path):
    return path.read_text(encoding="utf-8")


def load_lessons(root):
    for field in json.loads(read(root / "course-manifest.json"))["fields"]:
        for lesson in field["lessons"]:
            path = root / field["folder"] / lesson["file"]
            yield field["id"] + "-" + path.stem, (lesson, read(path))


class LessonChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.editions = {root: dict(load_lessons(root)) for root in (ROOT, ROOT / "en")}

    def test_checklist_manifest_and_lesson_agree(self):
        for root, lessons in self.editions.items():
            checklist = read(root / "checklist.html")
            rows = {
                key: html.unescape(body)
                for key, body in re.findall(
                    r'data-key="([^"]+)">[^<]*<strong>[^<]*</strong>[^<]*<a [^>]*>[^<]*</a>'
                    r'</label><p>(.*?)</p></li>', checklist
                )
            }
            for lesson_id, (lesson, page) in lessons.items():
                with self.subTest(edition=root.name, lesson=lesson_id):
                    formula = re.search(r'<div class="formula">(.*?)</div>', page)[1]
                    first = re.search(r'<label for="answer">(.*?)</label>', page)[1]
                    first = html.unescape(first)
                    first = first.removesuffix("（只填数值）").removesuffix(" (numbers only)")
                    self.assertEqual(html.unescape(formula), lesson["formula"])
                    self.assertEqual(first, lesson["q"])
                    self.assertEqual(html.unescape(re.search("<h1>(.*?)</h1>", page)[1]), lesson["title"])
                    item = rows[lesson["key"]]
                    self.assertIn(lesson["formula"], item)
                    self.assertTrue(item.endswith(first), item)

    def test_quizzes_have_distinct_worked_solutions_and_a_follow_up(self):
        for root, lessons in self.editions.items():
            for lesson_id, (lesson, page) in lessons.items():
                with self.subTest(edition=root.name, lesson=lesson_id):
                    sections = re.findall(r'<section class="quiz".*?</section>', page)
                    self.assertEqual(len(sections), 2)
                    worked = [re.findall(r'</summary><p>(.*?)</p>', s) for s in sections]
                    self.assertEqual([len(a) for a in worked], [2, 1])
                    self.assertNotEqual(worked[0][0], worked[1][0])
                    if lesson["key"] in INTRO_CHECKS and root == ROOT:
                        solution, question, follow_up = INTRO_CHECKS[lesson["key"]]
                        self.assertIn(question, html.unescape(sections[0]))
                        self.assertEqual(list(map(html.unescape, worked[0])), [solution, follow_up])

    def check_answers(self, expected):
        for lesson_id, values in expected.items():
            for root, lessons in self.editions.items():
                with self.subTest(edition=root.name, lesson=lesson_id):
                    page = lessons[lesson_id][1]
                    answers = PageInfo(page).answers
                    for actual, value in zip(answers, values, strict=True):
                        self.assertAlmostEqual(actual, value)

    def test_introductory_pairs(self):
        # Each pair is calculated from the givens in the question and its requested units.
        self.check_answers({
            "00-01": (20/5, (2000-400)/800),
            "00-02": (-3*2, -3*2+4),
            "01-01": (12/3, 15/5),
            "01-02": (3*2, 2*4),
            "02-01": (sqrt(9), round(10/(2*pi), 2)),
            "02-02": (300/150, 2/(2/.4)*100),
            "03-01": (80-20, 50-20),
            "03-02": (600/200, 90*(127+273)/(27+273)),
            "04-01": (.02*100, .5/.01),
            "04-02": (20/10, 20**2/5),
            "05-01": (sin(0), 3/2),
            "05-02": (2, 400/500),
            "06-01": (1/sqrt(1-0**2), 1/sqrt(1-.6**2)),
            "06-02": (2, 1),
            "07-01": (1-.3, 1-.2-.5),
            "07-02": (3**2, (3/2)**2),
            "08-01": (1240/4, round(1240/6)),
            "08-02": (4*4/8, 2*6/8),
            "09-01": (3-2, 1240/1),
            "09-02": (3, 4e5*sqrt(1-300/400)*2e-6),
            "10-01": (1000/2**2, 1000/2**3),
            "10-02": (2, round(.005*931.5, 2)),
            "11-01": ((2*2-1)/3, (2-1-1)/3),
            "11-02": (200*.5, (83-5)/.6/10),
            "12-01": (sqrt(9), round(4*pi/3*1e12*.001**3)),
            "12-02": (4, round(sqrt(2), 2)),
            "13-01": (3**2, 4/5**2),
            "13-02": ((600-500)/500, 70*100),
            "14-01": (24/6, 7/(1/3-1/6)),
            "14-02": (-2*.04, abs(-2.5*.04)),
            "15-01": (sqrt(2*1*2), 2*2*8),
            "15-02": (100*.5**2, .25**2),
            "16-01": (5*exp(0), round(8*exp(-2), 2)),
            "16-02": (2*10, 2*25),
            "17-01": (1+3*.2, 2+4*.5),
            "17-02": (4, .12*.05/.2),
            "18-01": (3/sqrt(9), 5/sqrt(25)),
            "18-02": (8-10, 12-15),
        })

    def test_unit_conversions_and_rounded_keys(self):
        eps0 = 8.85e-12
        k, q, h = 1.381e-23, 1.602e-19, 6.626e-34
        self.check_answers({
            "01-08": (round(2*7.29e-5*sin(pi/4)*1e4, 2), 20**2*.5),
            "02-04": (10*log10(1e-4/1e-6), 20*log10(10)),
            "03-09": (1/(5-1), 2.9e-3/5800*1e9),
            "04-05": (eps0/(.1e-3/2)*1e6, eps0*.01/.001*1e12),
            "04-07": (20*.01*.5/.2, .01*.1/.1*1e3),
            "05-04": (cos(pi/4)**2, cos(pi/3)**2),
            "05-09": (round(sqrt(500e-9*.5/(2*pi))*1e3, 1), round(pi*(.3e-3)**2/600e-9*1e3)),
            "06-03": (3+3, round(3/.94, 2)),
            "07-07": (round(sqrt(2*3), 3), 2*2+1),
            "08-03": (sin(pi/4)**2, 100*sin(pi/2)**2),
            "08-04": (2*2**2, 2*3**2-2-6),
            "08-05": (round(h*6e6/(2*k)*1e6), round(h*10e6/(2*k)*1e6)),
            "08-12": (round(1e12/9192631770, 1), 1),
            "09-10": (2, round(1/(q*7e-11)/1e28, 1)),
            "09-13": (2**3, round(12*pi**4/5*8.314*(30/343)**3, 2)),
            "10-06": (round((sin(radians(15))/sin(radians(45)))**4, 4), 2),
            "11-06": (2**-2, round(4*pi/137**2/(3*20**2)*389400, 2)),
            "12-07": (round(1e4*q/k/1e8, 2), 1e20*10*3/1e21),
            "13-03": (2*3**2, round(5*1000**2/4.30e-9/1e14, 1)),
            "13-09": (round(2**(2.8*.4), 2), 1),
            "14-05": tuple(round((1361*(1-a)/(4*5.67e-8))**.25) for a in (.3, .4)),
            "14-08": (round(10**1.5), 100*10**(-2)),
            "14-10": (21, round(1e21/(3300*10*1e6)/3.156e7)),
            "15-07": (.002/.02*1e3, 20*1),
            "15-09": (.1*100, .5*.1*10**2),
            "15-11": (1000*(2-1), 2),
            "15-13": (round(100*8.314*300/1e3, -1), 330/300),
            "16-04": (round(pi/2, 3), round(pi/e**2, 3)),
            "17-08": (1, round(.4/sqrt(5), 2)),
            "17-17": (1, 1/.1),
            "18-05": (round(100*erf(2/sqrt(2))), round(.02/sqrt(12), 4)),
            "18-07": (round(sqrt(4*k*300*1e3*1e4)*1e6, 2), round(sqrt(2*q*.001*1e6)*1e9)),
        })

    def test_extended_fields(self):
        def eyring_ratio(enthalpy):
            # Fixed activation enthalpy and entropy. The prefactor scales with T.
            return round((310 / 300) * exp(enthalpy / 8.314 * (1/300 - 1/310)), 2)

        self.check_answers({
            "19-02": (3**4, 2**4 / 2),
            "19-06": (1 + 2*1.4/2.4 * (2**2-1), 2.4/.4),
            "19-10": (1, round((9*3/4)**(1/3), 1)),
            "20-08": (round(2 + .906/14.57, 2), log(3200/100, 16)),
            "21-05": ((3-1)//2, (5-1)//2),
            "22-03": (eyring_ratio(50000), eyring_ratio(100000)),
            "23-03": (2**4, 88.5 * 2**4 / 20),  # energy per turn in keV
            "23-04": (round(35640 * 11000 / 1e6), 3e8/500e6),
            "24-03": (100*337/1000, 2-1.1),
            "24-07": (2**4, 10*.8*(50-30)),
            "25-04": (round(2*11/500e-9*(3e4/3e8)**2, 1), .44*.5**2),
            "25-05": (round(2*sqrt(2), 2), round(2*sqrt(2)-2, 2)),
        })


if __name__ == "__main__":
    unittest.main()
