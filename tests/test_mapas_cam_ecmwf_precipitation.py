import copy
import unittest
from unittest.mock import patch

import meteo_mapas_cam


class MapasCamEcmwfPrecipitationTests(unittest.TestCase):
    def payload(self):
        return {
            "latitude": 40.2,
            "longitude": -3.6,
            "elevation": 615,
            "hourly": {
                "time": ["2026-12-24T00:00", "2026-12-24T01:00"],
                "precipitation": [-0.2, 0.4],
                "rain": [-0.1, None],
            },
            "daily": {
                "time": ["2026-12-24"],
                "precipitation_sum": [-0.3],
            },
        }

    @patch("meteo_mapas_cam.fetch_json")
    def test_ecmwf_fresh_data_is_normalized_before_return(self, fetch):
        fetch.return_value = self.payload()
        result = meteo_mapas_cam.request_model(
            {"latitude": 40.2, "longitude": -3.6, "elevation": 615},
            "ecmwf",
        )
        self.assertEqual(result["hourly"]["precipitation"], [0.0, 0.4])
        self.assertEqual(result["hourly"]["rain"], [0.0, None])
        self.assertEqual(result["daily"]["precipitation_sum"], [0.0])

    @patch("meteo_mapas_cam.fetch_json")
    def test_gfs_is_not_changed(self, fetch):
        fetch.return_value = self.payload()
        result = meteo_mapas_cam.request_model(
            {"latitude": 40.2, "longitude": -3.6, "elevation": 615},
            "gfs",
        )
        self.assertEqual(result["hourly"]["precipitation"], [-0.2, 0.4])
        self.assertEqual(result["hourly"]["rain"], [-0.1, None])
        self.assertEqual(result["daily"]["precipitation_sum"], [-0.3])

    def test_ecmwf_stale_fallback_is_normalized_without_mutating_history(self):
        previous = {
            "status": "ok",
            "model": "ecmwf_ifs025",
            "retrieved_at": "2026-12-23T00:00:00+00:00",
            "hourly": {
                "time": ["2026-12-23T00:00"],
                "precipitation": [-0.5],
                "rain": [-0.4],
            },
            "daily": {
                "time": ["2026-12-23"],
                "precipitation_sum": [-1.0],
            },
        }
        original = copy.deepcopy(previous)
        result = meteo_mapas_cam.keep_previous(previous, "ecmwf", "API no disponible")
        self.assertEqual(result["status"], "stale")
        self.assertEqual(result["hourly"]["precipitation"], [0.0])
        self.assertEqual(result["hourly"]["rain"], [0.0])
        self.assertEqual(result["daily"]["precipitation_sum"], [0.0])
        self.assertEqual(previous, original, "No debe modificar el histórico/copia de entrada")

    def test_null_values_remain_null(self):
        hourly = {"precipitation": [None, -0.01], "rain": [None, -0.02]}
        daily = {"precipitation_sum": [None, -0.03]}
        meteo_mapas_cam.normalize_ecmwf_precipitation(hourly, daily, "ecmwf")
        self.assertEqual(hourly["precipitation"], [None, 0.0])
        self.assertEqual(hourly["rain"], [None, 0.0])
        self.assertEqual(daily["precipitation_sum"], [None, 0.0])


if __name__ == "__main__":
    unittest.main()
