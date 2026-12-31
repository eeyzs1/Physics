"""Independent small-model checks for the bilingual research assignments."""

from collections import Counter
from fractions import Fraction
from html import unescape
from itertools import product
import json
from math import cos, exp, hypot, log, pi, radians, sin, sqrt
from pathlib import Path
import re
from statistics import mean, pvariance, variance
import unittest

from tools.check_course import PageInfo
from tools.course_data import parse_rows
from tools.expanded_fields import PROJECTS, PROJECT_READING


ROOT = Path(__file__).resolve().parents[1]


def midpoint(f, end, steps=2048):
    h = end / steps
    return h * sum(f((j + 0.5) * h) for j in range(steps))


def projects(root):
    fields = json.loads((root / 'course-manifest.json').read_text(encoding='utf-8'))['fields']
    return {
        field['id']: (field, (root / field['folder'] / 'research.html').read_text(encoding='utf-8'))
        for field in fields if 'project' in field
    }


class ResearchChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.zh, cls.en = projects(ROOT), projects(ROOT / 'en')

    def benchmark(self, field, *values):
        """Check calculated values specifically in the worked section of both editions."""
        for edition in (self.zh, self.en):
            with self.subTest(field=field, edition='zh' if edition is self.zh else 'en'):
                _, page = edition[f'{field:02d}']
                result = re.search(r'<details class="project-check">.*?</summary><p>(.*?)</p>', page)
                self.assertIsNotNone(result)
                for value in values:
                    self.assertIn(str(value), unescape(result[1]).replace('、', ', '))

    def test_project_prompt_links_values_and_keys_match(self):
        rows = parse_rows(PROJECTS, 7)
        self.assertEqual({r[0] for r in rows}, set(PROJECT_READING))
        self.assertEqual(set(self.zh), set(self.en))
        self.assertEqual(len(rows), len(self.zh))
        for ident, title, method, check, evidence, control, extension in rows:
            with self.subTest(field=ident):
                prereq, label, url = PROJECT_READING[ident]
                lesson_key, = [l['key'] for l in self.zh[ident][0]['lessons'] if l['title'] == prereq]
                question, mark, setup = method.partition('？')
                self.assertTrue(question and mark and setup)
                for item in (title, question + mark, setup, check, evidence, control, extension):
                    self.assertIn('>' + item + '<', unescape(self.zh[ident][1]))
                data = []
                for edition in (self.zh, self.en):
                    field, page = edition[ident]
                    self.assertEqual(PageInfo(page).keys, [ident + '-research'])
                    self.assertIn('<h1>' + field['project']['title'] + '</h1>', unescape(page))
                    lesson, = [l for l in field['lessons'] if l['key'] == lesson_key]
                    for target, text in [(lesson['file'], lesson['title']), (url, label)]:
                        self.assertIn(f'<a href="{target}">{text}</a>', unescape(page))
                    # Compare each authored paragraph separately, ignoring translated prose.
                    main = page.split('<p class="lead">')[1].split('<aside>')[0]
                    sections = re.findall(r'<section>(.*?)</section>', page, re.S)[:2]
                    paragraphs = [main] + re.findall(r'<p>(.*?)</p>', ''.join(sections))
                    self.assertEqual(len(paragraphs), 6)
                    data.append([Counter(re.findall(r'[0-9]+(?:\.[0-9]+)?', p)) for p in paragraphs])
                self.assertEqual(*data)

    def test_pendulum_period_by_arithmetic_geometric_mean(self):
        ratios = []
        for angle in (5, 30, 60):
            a, b = 1, cos(radians(angle) / 2)
            for _ in range(6):
                a, b = (a + b) / 2, sqrt(a * b)
            ratios.append(1 / a)
        self.benchmark(1, *(f'{r:.5f}' for r in ratios))
        self.assertEqual([1 - 1 / r > .01 for r in ratios], [False, True, True])

    def test_two_spring_modes(self):
        low, high = sqrt(100), sqrt(100 + 2 * 10.5)
        self.benchmark(2, f'{low:g} rad/s', f'{high:g} rad/s', f'{(low + high) / 2:g}t',
                       f'{(high - low) / 2:g}t')

    def test_heat_capacity_peak_from_level_variance(self):
        for degeneracy in (1, 3):
            def heat(t):
                p = degeneracy / (exp(1 / t) + degeneracy)
                return p * (1 - p) / t**2
            # Dense direct search, independent of the stationary-point equation.
            peak = max((i / 1e6 for i in range(300000, 460000)), key=heat)
            self.benchmark(3, f'{peak:.5f}', f'{heat(peak):.5f}')

    def test_image_charge_on_axis(self):
        self.benchmark(4, *(Fraction(1, u - 1) - Fraction(1, u + 1) for u in (2, 3)))

    def test_far_field_first_zeros(self):
        # Integrate the circular pupil in strips using x = sin(theta) in radius units.
        def amplitude(u):
            return midpoint(lambda a: cos(a)**2 * cos(pi * u * sin(a)), pi / 2)
        a, b = 1, 1.5
        for _ in range(24):
            mid = (a + b) / 2
            if amplitude(mid) > 0:
                a = mid
            else:
                b = mid
        ratio = 500e-9 / 100e-6
        self.benchmark(5, f'{ratio:.5f}', f'{mid * ratio:.5f}')

    def test_invariant_energy_threshold(self):
        # m = c = 1, so a moving particle has energy 1 + K.
        for target_at_rest in (True, False):
            lo, hi = 0, 5
            for _ in range(60):
                k = (lo + hi) / 2
                energy = 2 + (k if target_at_rest else 2 * k)
                momentum2 = (1 + k)**2 - 1 if target_at_rest else 0
                if energy**2 - momentum2 < 3**2:
                    lo = k
                else:
                    hi = k
            self.benchmark(6, f'K={k:.1f}m')

    def test_well_by_discrete_rayleigh_quotient(self):
        for n in (9, 19):
            v = [sin(pi * j / (n + 1)) for j in range(n + 2)]
            e = sum((x - y)**2 for x, y in zip(v, v[1:])) * (n + 1)**2 / sum(x*x for x in v)
            self.benchmark(7, f'{e:.5f}')

    def test_detuned_rabi_first_peak(self):
        w = hypot(1, 1)
        t = pi / w
        self.benchmark(8, Fraction((sin(w * t / 2) / w)**2).limit_denominator(), 'π/(√2 Ω)')
        # When the drive is off, the stated Pauli-Z term preserves populations.
        rho = [[.5, .5], [.5, .5]]
        for i, j in product((0, 1), repeat=2):
            term = .2 / 2 * (((-1)**(i+j)) * rho[i][j] - rho[i][j])
            self.assertAlmostEqual(term, 0 if i == j else -.1)

    def test_chain_including_degeneracy(self):
        ring = sorted(round(-2 * cos(2 * pi * j / 4)) for j in range(4))
        chain = [-2 * cos(pi * j / 5) for j in range(1, 5)]
        self.benchmark(9, ', '.join(map(str, ring)).replace('-', '−'), f'{max(chain)-min(chain):.5f}')

    def test_censored_lifetime_and_truncated_boundary(self):
        samples, end = (1, 2, 3, 6), 4
        seen = [t for t in samples if t <= end]
        exposure = sum(min(t, end) for t in samples)
        self.benchmark(10, f'{mean(samples)} s', f'{Fraction(exposure, len(seen))} s')
        self.assertEqual(mean(seen), end / 2)
        log_l = [-sum(seen) / t - len(seen) * log(t * (1 - exp(-end / t))) for t in (1, 2, 10, 100)]
        self.assertTrue(all(x < y for x, y in zip(log_l, log_l[1:])))

    def test_poisson_signal_and_upper_limit(self):
        for n in (1, 7):
            fit = max(range(20), key=lambda s: (s + 3)**n * exp(-s - 3))
            self.assertEqual(fit, max(0, n - 3))
        self.benchmark(11, f'{-log(.10):.5f}')

    def test_density_period_ratios(self):
        for n in (1, 4, 9):
            # Count time to the first zero using the second-order position recurrence.
            h = .0001
            a, b, steps = 1, 1 - h*h*n/2, 1
            while b > 0 and steps < 20000:
                a, b = b, (2 - h*h*n)*b - a
                steps += 1
            period = 4 * h * (steps - 1 + a / (a - b))
            ratio = Fraction(period / pi).limit_denominator(10)
            self.assertAlmostEqual(period, float(ratio) * pi)
            self.benchmark(12, ('π' if ratio.numerator == 1 else f'{ratio.numerator}π')
                           + ('' if ratio.denominator == 1 else f'/{ratio.denominator}'))

    def test_equality_time(self):
        a = .2 / .8
        self.benchmark(13, str(a), f'{midpoint(lambda x: x / sqrt(.2 + .8*x), a):.5f}')

    def test_time_inversion_noise(self):
        for length in (2, 1.01):
            time = .2 + .4 * length
            inferred = (time + .001 - .6) / (length - 1)
            self.benchmark(14, f'{inferred - .4:.3g}')

    def test_walk_time_rescaling(self):
        endpoints = [sum(steps) for steps in product((-1, 1), repeat=2)]
        self.assertEqual(Counter(endpoints), {-2: 1, 0: 2, 2: 1})
        for length in (1, .5):
            dt = .5 * length**2
            steps = int(50 / dt)
            msd = steps * length**2
            self.benchmark(15, f'{steps}', f'{msd:g} μm²', f'{sqrt(msd):g} μm')

    def test_sine_projection(self):
        def profile(x):
            return exp(-.1) * sin(pi*x) + .5 * exp(-.9) * sin(3*pi*x)
        for j in (1, 3):
            c = midpoint(lambda x: 2 * profile(x) * sin(j*pi*x), 1)
            self.benchmark(16, f'{c:.5f}')

    def test_euler_energy_growth_and_invariant(self):
        h = .1
        x, v, y, w = 1, 0, 1, 0
        for _ in range(100):
            x, v = x + h*v, v - h*x
            w -= h*y
            y += h*w
            self.assertAlmostEqual(y*y + w*w - h*y*w, 1)
        self.benchmark(17, f'{x*x + v*v:.5f}')

    def test_shared_noise_by_enumeration(self):
        # Symmetric signs give exactly the specified second moments.
        batches = [[2*b + 3*e for e in noise] for b, *noise in product((-1, 1), repeat=10)]
        batch_var = pvariance([mean(batch) for batch in batches])
        diff_var = pvariance([batch[0] - batch[1] for batch in batches])
        self.benchmark(18, f'{batch_var:g} mm²', f'{diff_var:g} mm²')

    def test_pipe_by_radial_quadrature(self):
        for r in (.001, .002):
            flux = midpoint(lambda x: 2*pi*x * 10 * (r*r - x*x) / .004, r)
            speed = flux / (pi * r**2)
            re_d = 2 * r * speed * 1000 / .001
            self.benchmark(19, f'{speed:.5f}', f'{re_d:.4g}')

    def test_logistic_map_two_cycle(self):
        x, r = .2, 3.2
        for _ in range(100):
            x = r * x * (1 - x)
        y = r * x * (1 - x)
        lyap = log(abs(r*r * (1 - 2*x) * (1 - 2*y))) / 2
        self.benchmark(20, f'{x:.5f}', f'{y:.5f}', f'{lyap:.5f}'.replace('-', '−'))

    def test_chsh_from_joint_operators(self):
        # For Phi+, only rows and columns indexed by 00 and 11 contribute.
        a = (((1, 0), (0, -1)), ((0, 1), (1, 0)))
        correlations = []
        for left in a:
            for sign in (1, -1):
                correlations.append(sum(
                    left[i][j] * (a[0][i][j] + sign*a[1][i][j]) / sqrt(2)
                    for i, j in product((0, 1), repeat=2)
                ) / 2)
        s = sum(correlations[:3]) - correlations[3]
        self.benchmark(21, f'{1-2/s:.5f}', f'{.8*s:.5f}')

    def test_curvature_and_reduced_masses(self):
        for h in (.5, .25):
            k = 2 * (2*h*h + h**4) / h**2
            frequencies = [sqrt(k*(1 + m)/m) for m in (1, 2)]
            self.benchmark(22, f'{k:g}', f'{frequencies[1]/frequencies[0]:.5f}')

    def test_beam_covariance_by_tracking(self):
        points = list(product((-2, 2), (-1, 1)))
        lens = [(x, v - x) for x, v in points]
        final = [(x + v, v) for x, v in lens]
        sx, sv = [pvariance(q) for q in zip(*final)]
        cov = mean(x*v for x, v in final)
        self.benchmark(23, f'[[{sx},{cov}],[{cov},{sv}]]')
        self.assertEqual(sqrt(sx*sv - cov**2), 2)

    def test_collection_integrals(self):
        front = midpoint(lambda x: exp(-x) * exp(-x), 1)
        back = midpoint(lambda x: exp(-x) * exp(x-1), 1)
        self.benchmark(24, f'{front:.5f}', f'{back:.5f}')
        self.assertTrue(back < front < 1 - exp(-1))

    def test_transfer_scores_with_missing_response(self):
        a, b = [4, 3, 2, 3], [3, 2, 1, 2]
        se = sqrt(variance(a) / len(a) + variance(b) / len(b))
        self.benchmark(25, f'K={12-5} J', f'{se:.5f}')
        for value in (0, 4):
            for edition in (self.zh, self.en):
                _, page = edition['25']
                self.assertIn(f'{mean(a + [value]) - mean(b):.1f}', page)


if __name__ == '__main__':
    unittest.main()
